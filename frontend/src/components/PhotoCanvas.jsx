import { useState } from "react";
import { Stage, Layer, Image as KonvaImage } from "react-konva";
import useImage from "use-image";
import { useAuthedImage } from "../utils/useAuthedImage";

const MAX_WIDTH = 640;

// One photo, with zoom controls on top of it.
// Children are drawn on top of the photo: children(s), where s = screen pixels per image pixel.
function PhotoCanvas({ imageUrl, width, height, onStageClick, children }) {
  const { src } = useAuthedImage(imageUrl);
  const [image] = useImage(src);
  const [zoom, setZoom] = useState(1);

  const fit = Math.min(1, MAX_WIDTH / width);
  const s = fit * zoom;
  const stageWidth = width * s;
  const stageHeight = height * s;

  function handleClick(e) {
    if (!onStageClick) return;
    const pos = e.target.getStage().getPointerPosition();
    onStageClick(pos.x / s, pos.y / s);
  }

  return (
    <div className="canvas-wrap">
      <div className="zoom-controls">
        <button className="btn btn-small" onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>−</button>
        <span>{Math.round(zoom * 100)}%</span>
        <button className="btn btn-small" onClick={() => setZoom((z) => Math.min(4, z + 0.5))}>+</button>
        <button className="btn btn-small" onClick={() => setZoom(1)}>Fit</button>
      </div>
      <div className="canvas-scroll">
        <Stage width={stageWidth} height={stageHeight} onClick={handleClick}>
          <Layer>
            <KonvaImage image={image} width={stageWidth} height={stageHeight} />
            {children(s)}
          </Layer>
        </Stage>
      </div>
    </div>
  );
}

export default PhotoCanvas;