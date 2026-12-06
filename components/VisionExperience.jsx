"use client";

import { useEffect, useRef } from "react";
import { mountVision } from "../lib/vision-controller";
import VisionSettings from "./VisionSettings";
import VisionStage from "./VisionStage";

export default function VisionExperience() {
  const root = useRef(null);

  useEffect(() => mountVision(root.current), []);

  return (
    <>
      <main ref={root}>
        <header>
          <div>
            <div className="brand">헤이현 · @hey.hyeonnn</div>
            <h1>내 눈엔 이렇게 보여요</h1>
            <p>같은 장면에서 원본과 시야 효과를 비교해 보세요.</p>
          </div>
          <div className="actions">
            <button type="button" className="primary" id="openPhoto">
              내 사진 넣기
            </button>
            <input
              id="photoFile"
              type="file"
              accept="image/*,.heic,.heif"
              hidden
              aria-label="사진 파일"
            />
            <button type="button" id="openVideo">
              동영상 열기
            </button>
            <input
              id="videoFile"
              type="file"
              accept="video/*,.mov,.m4v"
              hidden
              aria-label="동영상 파일"
            />
            <button type="button" id="closeFile" hidden>
              파일 닫기
            </button>
          </div>
        </header>
        <nav className="sources" aria-label="장면 선택">
          <button id="night" aria-pressed="true">
            서울 세종대로
          </button>
          <button id="alley" aria-pressed="false">
            골목 안경 체험
          </button>
          <span className="filename" id="filename" hidden></span>
        </nav>
        <p className="source-help">
          내 사진이나 영상을 열면 현재 장면이 바뀝니다. 파일을 화면 위에 놓아도
          됩니다.
        </p>
        <p className="vision-notice" id="visionNotice">
          체험용 시뮬레이션입니다. 같은 도수나 색각 유형이어도 실제로 보이는
          흐림과 색은 사람마다 다를 수 있습니다.
        </p>
        <div className="layout">
          <VisionStage />
          <VisionSettings />
        </div>
        <footer>
          선택한 사진과 동영상은 이 탭에서만 임시 처리합니다.{" "}
          <a
            href="https://lume.ufrgs.br/handle/10183/27630"
            target="_blank"
            rel="noopener noreferrer"
          >
            적색맹·녹색맹 모델 (Machado)
          </a>
          {" · "}
          <a
            href="https://pubmed.ncbi.nlm.nih.gov/9316278/"
            target="_blank"
            rel="noopener noreferrer"
          >
            청색맹 모델 (Brettel)
          </a>
        </footer>
      </main>
      <dialog id="shareDialog">
        <form method="dialog">
          <label htmlFor="shareUrl" id="shareLabel">
            효과 설정이 담긴 주소
          </label>
          <input id="shareUrl" readOnly />
          <button>닫기</button>
        </form>
      </dialog>
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <filter
          id="colorFilter"
          x="0"
          y="0"
          width="100%"
          height="100%"
          colorInterpolationFilters="linearRGB"
        >
          <feColorMatrix id="matrix" type="matrix" />
        </filter>
        <filter
          id="tritanFilter"
          x="0"
          y="0"
          width="100%"
          height="100%"
          colorInterpolationFilters="linearRGB"
        >
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            result="planeSide"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7.92482 -5.66475 -2.26007 0 0.5"
          />
          <feComponentTransfer in="planeSide" result="planeMask">
            <feFuncA type="discrete" tableValues="0 1" />
          </feComponentTransfer>
          <feColorMatrix
            id="tritanA"
            in="SourceGraphic"
            type="matrix"
            result="firstProjection"
          />
          <feComposite
            in="firstProjection"
            in2="planeMask"
            operator="in"
            result="firstPlane"
          />
          <feColorMatrix
            id="tritanB"
            in="SourceGraphic"
            type="matrix"
            result="secondProjection"
          />
          <feComposite in="firstPlane" in2="secondProjection" operator="over" />
        </filter>
      </svg>
    </>
  );
}
