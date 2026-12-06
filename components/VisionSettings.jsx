export default function VisionSettings() {
  return (
    <aside aria-label="시야 효과 설정">
      <div id="lab">
        <h2>어떻게 보이나요?</h2>
        <div
          className="modes"
          id="modes"
          role="group"
          aria-label="시야 효과 선택"
        >
          <button data-mode="myopia" aria-pressed="true">
            근시
          </button>
          <button data-mode="astigmatism" aria-pressed="false">
            난시
          </button>
          <button data-mode="hyperopia" aria-pressed="false">
            원시
          </button>
          <button data-mode="color" aria-pressed="false">
            색각 차이
          </button>
        </div>
      </div>
      <div className="settings">
        <label id="colorOptions" hidden>
          색각 유형
          <select id="colorType">
            <option value="protan">적색 계열 (Protan)</option>
            <option value="deutan">녹색 계열 (Deutan)</option>
            <option value="tritan">청황 계열 (Tritan)</option>
            <option value="mono">색 정보 없음 (회색조)</option>
          </select>
        </label>
        <label htmlFor="alleyPower" id="alleyPowerRow" hidden>
          골목의 근시 예시
          <select id="alleyPower">
            <option value="manual">직접 흐림 조절</option>
            <option value="-1">−1.00도(D)</option>
            <option value="-3">−3.00도(D)</option>
            <option value="-6">−6.00도(D)</option>
          </select>
        </label>
        <label htmlFor="intensity" id="intensityRow" className="slider-label">
          <span id="intensityLabel">흐림 강도</span>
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
          <div className="quick-optics">
            <p id="effectSummary">
              도수에 따라 선명하게 볼 수 있는 거리가 달라집니다.
            </p>
            <div
              className="quick-presets"
              id="examplePowers"
              role="group"
              aria-label="도수 예시"
            >
              <button type="button" data-level="0" aria-pressed="true">
                −1도(D)
              </button>
              <button type="button" data-level="1" aria-pressed="false">
                −3도(D)
              </button>
              <button type="button" data-level="2" aria-pressed="false">
                −5도(D)
              </button>
            </div>
          </div>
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
          <details className="advanced-optics" id="advancedOptics">
            <summary>도수로 직접 설정</summary>
            <p id="prescriptionHelp">
              근시 도수를 입력하면 도수 예시를 바꿀 수 있어요.
            </p>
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
            <label htmlFor="reserve">
              초점 조절 여유
              <input
                type="number"
                id="reserve"
                min="0"
                max="10"
                step=".25"
                defaultValue="4"
              />
            </label>
            <p className="advanced-help">
              초점 조절 여유는 눈이 가까운 곳에 초점을 맞출 수 있는 범위입니다.
              모르면 기본값으로 체험해 보세요.
            </p>
          </details>
        </div>
        <p id="instruction"></p>
        <div id="regionTools" className="region-tools" hidden>
          <button id="selectRegion">사진에서 영역 선택</button>
          <button id="resetRegion" hidden>
            영역 초기화
          </button>
        </div>
        <button id="park" className="share-button" hidden>
          안경 내리기
        </button>
        <button id="shareButton" className="share-button">
          설정 링크 복사
        </button>
      </div>
    </aside>
  );
}
