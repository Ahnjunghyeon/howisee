import {
  MapPin,
  ScanEye,
  ZoomIn,
  ChevronDown,
  ChevronsLeftRight,
} from "lucide-react";

export default function VisionStage() {
  return (
    <section className="media" aria-label="화면 비교">
      <div className="viewer-menu">
        <label className="viewer-field">
          <span className="field-label">
            <MapPin size={15} aria-hidden="true" />
            장면
          </span>
          <span className="select-shell">
            <select id="sceneSelect" defaultValue="night">
              <option value="night">서울 세종대로</option>
              <option value="alley">골목 안경 체험</option>
              <option id="localScene" value="local" hidden>
                내 사진·영상
              </option>
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </span>
        </label>
        <label className="viewer-field" id="lab">
          <span className="field-label"><ScanEye size={15} aria-hidden="true" /> 효과</span>
          <span className="select-shell">
            <select id="modes" defaultValue="myopia">
              <option value="myopia">근시</option>
              <option value="astigmatism">난시</option>
              <option value="hyperopia">원시</option>
              <option value="color">색맹 체험</option>
            </select>
          </span>
        </label>
        <label className="viewer-field" id="detailField">
          <span className="field-label">
            <ZoomIn size={15} aria-hidden="true" />
            확대
          </span>
          <span className="select-shell">
            <select id="detailViews" defaultValue="overview">
              <option value="overview">전체</option>
              <option value="front">앞차</option>
              <option value="mirror">룸미러</option>
              <option value="sign">표지판</option>
              <option value="navigation">내비게이션</option>
              <option value="center" hidden>
                가운데 확대
              </option>
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </span>
        </label>
      </div>
      <div id="stage" className="stage" aria-busy="false">
        <canvas id="raw" aria-label="비교할 장면"></canvas>
        <div id="effect" className="effect">
          <canvas id="filtered" aria-hidden="true"></canvas>
        </div>
        <canvas
          id="overlay"
          className="stage-overlay"
          aria-hidden="true"
        ></canvas>
        <span id="before" className="badge before">
          원본
        </span>
        <span id="after" className="badge after">
          근시 효과
        </span>
        <input
          id="split"
          className="split"
          type="range"
          min="0"
          max="100"
          defaultValue="30"
          aria-label="원본과 효과의 경계 위치"
        />
        <div id="divider" className="divider" aria-hidden="true">
          <span className="divider-handle">
            <ChevronsLeftRight size={20} aria-hidden="true" />
          </span>
        </div>
        <span id="stageHint" className="hint" hidden></span>
      </div>
      <div id="playback" className="row video-controls" hidden>
        <button id="play">재생</button>
        <input
          id="seek"
          type="range"
          min="0"
          max="0"
          step="0.01"
          defaultValue="0"
          aria-label="동영상 재생 위치"
        />
        <output id="time"></output>
      </div>
    </section>
  );
}
