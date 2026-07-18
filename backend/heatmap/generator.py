import cv2
import numpy as np

class HeatmapGenerator:
    def __init__(self, decay_rate: float = 0.95, gaussian_sigma: int = 15):
        """
        Initializes the heatmap generator.
        - decay_rate: Temporal decay constant (lambda), keeping traces visible but clearing old paths.
        - gaussian_sigma: Spread of the Gaussian point for each pedestrian center.
        """
        self.decay_rate = decay_rate
        self.gaussian_sigma = gaussian_sigma
        self.accumulator = None

    def update(self, tracks, frame_shape):
        """
        Updates the heatmap accumulator matrix with new track coordinates.
        - frame_shape: Tuple (height, width)
        Returns:
            rgb_heatmap: Color colormapped heatmap frame
        """
        h, w = frame_shape[:2]
        
        # Initialize accumulator if shape changes or first run
        if self.accumulator is None or self.accumulator.shape != (h, w):
            self.accumulator = np.zeros((h, w), dtype=np.float32)

        # Apply decay to the previous frame's accumulator
        self.accumulator *= self.decay_rate

        # Create a single-frame delta/current frame heatmap
        current_heat = np.zeros((h, w), dtype=np.float32)
        
        for track in tracks:
            # Get centroid of pedestrian
            x1, y1, x2, y2 = track["bbox"]
            xc = int((x1 + x2) / 2)
            yc = int((y1 + y2) / 2)
            
            # Bound check center coordinates
            if 0 <= xc < w and 0 <= yc < h:
                # Add Gaussian distribution patch around center
                # Define local neighborhood box for performance
                r = self.gaussian_sigma * 3
                x_min = max(0, xc - r)
                x_max = min(w, xc + r)
                y_min = max(0, yc - r)
                y_max = min(h, yc + r)
                
                # Create grids
                y_grid, x_grid = np.ogrid[y_min - yc:y_max - yc, x_min - xc:x_max - xc]
                
                # 2D Gaussian kernel
                gaussian_patch = np.exp(-(x_grid**2 + y_grid**2) / (2.0 * self.gaussian_sigma**2))
                
                # Accumulate on current_heat canvas
                current_heat[y_min:y_max, x_min:x_max] += gaussian_patch

        # Combine accumulated history and current active positions
        self.accumulator += (1.0 - self.decay_rate) * current_heat
        
        # Max limit bounding
        self.accumulator = np.clip(self.accumulator, 0.0, 10.0)

        # Normalize accumulator to [0, 255] for image encoding
        norm_accum = cv2.normalize(self.accumulator, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)
        
        # Apply colormap (JET transforms cold blue to warm red)
        color_heatmap = cv2.applyColorMap(norm_accum, cv2.COLORMAP_JET)
        
        return color_heatmap

    def apply_overlay(self, original_frame, heatmap_frame, alpha: float = 0.5):
        """Overlays the colorized heatmap transparently onto the source frame."""
        return cv2.addWeighted(original_frame, 1.0 - alpha, heatmap_frame, alpha, 0)
