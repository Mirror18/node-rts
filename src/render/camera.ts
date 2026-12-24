export class Camera {
  public x: number = 0;
  public y: number = 0;
  public zoom: number = 1;
  public minZoom: number = 0.18;
  public maxZoom: number = 2.4;

  constructor(x = 0, y = 0, zoom = 1) {
    this.x = x;
    this.y = y;
    this.zoom = zoom;
  }

  public screenToWorld(screenX: number, screenY: number, canvasWidth: number, canvasHeight: number) {
    const cx = canvasWidth / 2;
    const cy = canvasHeight / 2;
    return {
      x: (screenX - cx) / this.zoom + this.x,
      y: (screenY - cy) / this.zoom + this.y,
    };
  }

  public worldToScreen(worldX: number, worldY: number, canvasWidth: number, canvasHeight: number) {
    const cx = canvasWidth / 2;
    const cy = canvasHeight / 2;
    return {
      x: (worldX - this.x) * this.zoom + cx,
      y: (worldY - this.y) * this.zoom + cy,
    };
  }

  public fitBounds(minX: number, minY: number, maxX: number, maxY: number, screenW: number, screenH: number, padding = 120) {
    this.x = (minX + maxX) / 2;
    this.y = (minY + maxY) / 2;

    const boundW = Math.max(200, maxX - minX + padding * 2);
    const boundH = Math.max(200, maxY - minY + padding * 2);

    const zoomX = screenW / boundW;
    const zoomY = screenH / boundH;
    this.zoom = Math.min(this.maxZoom, Math.max(this.minZoom, Math.min(zoomX, zoomY)));
  }
}
