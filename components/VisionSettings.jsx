import { SlidersHorizontal, ChevronDown, Link2, Glasses } from "lucide-react";

export default function VisionSettings() {
  return (
    <aside aria-label="시야 효과 설정">
      <h2>
        <SlidersHorizontal size={19} aria-hidden="true" /> 효과 조절
      </h2>
      <div className="settings">
        <label id="colorOptions" hidden>
          색맹 유형
          <select id="colorType">
            <option value="protan">적색맹 (Protanopia)</option>
            <option value="deutan">녹색맹 (Deuteranopia)</option>
            <option value="tritan">청색맹 (Tritanopia)</option>
            <option value="mono">회색조 (색 정보 없음)</option>
          </select>
        </label>
        <label htmlFor="alleyPower" id="alleyPowerRow" hidden>
          렌즈 밖 안경 도수
          <select id="alleyPower" defaultValue="-4">
            <option value="-1">−1.00도(D)</option>
            <option value="-3">−3.00도(D)</option>
            <option value="-4">−4.00도(D)</option>
            <option value="-6">−6.00도(D)</option>
          </select>
        </label>
        <label htmlFor="intensity" id="intensityRow" className="slider-label">
          <span id="intensityLabel">원본과 색 효과 섞기</span>
          <output id="strength" htmlFor="intensity">
            65%
          </output>
        </label>
        <input
          id="intensity"
          type="range"
          min="0"
          max="100"
          defaultValue="65"
        />
        <div className="optics" id="optics" hidden>
          <label htmlFor="sphere">
            <span id="sphereLabel">안경 도수</span>
            <input
              type="number"
              id="sphere"
              min="-12"
              max="8"
              step=".25"
              defaultValue="-1"
            />
          </label>
          <label htmlFor="cylinder" id="cylinderRow">
            난시 도수 (CYL)
            <input
              type="number"
              id="cylinder"
              min="-6"
              max="0"
              step=".25"
              defaultValue="-1.5"
            />
          </label>
          <label htmlFor="angle" id="angleOptions">
            난시 방향 (AXIS, °)
            <input
              type="number"
              id="angle"
              min="0"
              max="180"
              step="1"
              defaultValue="30"
            />
          </label>
        </div>
        <details className="scene-options" id="sceneOptions" hidden>
          <summary>
            초점과 거리 설정{" "}
            <ChevronDown
              size={16}
              className="disclosure-arrow"
              aria-hidden="true"
            />
          </summary>
          <p id="effectSummary">
            도수에 따라 선명하게 볼 수 있는 거리가 달라집니다.
          </p>
          <div className="optics">
            <label htmlFor="focusDistance">
              어디를 볼까요?<select id="focusDistance"></select>
            </label>
            <label htmlFor="subjectDistance" id="subjectRow" hidden>
              사진 속 대상 거리
              <select id="subjectDistance">
                <option value="0.4">가까이</option>
                <option value="2">중간</option>
                <option value="20">멀리</option>
              </select>
            </label>
            <div id="regionTools" className="region-tools" hidden>
              <button id="selectRegion">사진에서 영역 선택</button>
              <button id="resetRegion" hidden>
                영역 초기화
              </button>
            </div>
          </div>
        </details>
        <button id="park" className="share-button" hidden>
          <Glasses size={18} aria-hidden="true" /> 안경 내리기
        </button>
        <button id="shareButton" className="quiet-action">
          <Link2 size={17} aria-hidden="true" /> 설정 링크 복사
        </button>
      </div>
    </aside>
  );
}
