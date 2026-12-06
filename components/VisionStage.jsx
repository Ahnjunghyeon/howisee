export default function VisionStage() {
  return (
    <section className="media" aria-label="화면 비교">
      <div
        id="comparison"
        className="row comparison-controls"
        role="group"
        aria-label="비교 화면 보기"
        hidden
      >
        <button type="button" data-view="original" aria-pressed="false">
          원본만
        </button>
        <button type="button" data-view="split" aria-pressed="true">
          나눠 보기
        </button>
        <button type="button" data-view="effect" aria-pressed="false">
          효과만
        </button>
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
          <span>‹ ›</span>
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
      <div className="caption">
        <span id="caption">
          앞차의 브레이크등, 룸미러 속 뒤차, 대시보드 내비를 비교해 보세요.
        </span>
        <span id="status" role="status"></span>
      </div>
    </section>
  );
}
