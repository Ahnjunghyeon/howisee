"use client";

import { useEffect, useRef } from "react";
import { Eye, ImagePlus, Video, X, Info, ChevronDown } from "lucide-react";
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
            <div className="brand">
              <span className="brand-symbol">
                <Eye size={18} aria-hidden="true" />
              </span>
              @hey.hyeonnn
            </div>
            <h1>내 눈엔 이렇게 보여요</h1>
          </div>
          <div className="actions">
            <button type="button" className="primary" id="openPhoto">
              <ImagePlus size={18} aria-hidden="true" />
              <span id="photoLabel">내 사진 넣기</span>
            </button>
            <input
              id="photoFile"
              type="file"
              accept="image/*,.heic,.heif"
              hidden
              aria-label="사진 파일"
            />
            <button type="button" id="openVideo">
              <Video size={18} aria-hidden="true" />
              <span>동영상 열기</span>
            </button>
            <input
              id="videoFile"
              type="file"
              accept="video/*,.mov,.m4v"
              hidden
              aria-label="동영상 파일"
            />
          </div>
        </header>
        <div className="file-state" id="fileState" hidden>
          <span className="filename" id="filename"></span>
          <button type="button" id="closeFile" hidden>
            <X size={16} aria-hidden="true" /> 파일 닫기
          </button>
        </div>
        <p className="file-status" id="status" role="status"></p>
        <div className="layout">
          <VisionStage />
          <VisionSettings />
        </div>
        <footer>
          <details className="usage-notes">
            <summary>
              <Info size={16} aria-hidden="true" /> 앱 이용 안내{" "}
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="disclosure-arrow"
              />
            </summary>
            <p>
              체험용 시뮬레이션입니다. 같은 도수나 색각 유형이어도 실제 시야는
              사람마다 다를 수 있습니다.
            </p>
            <p>
              비교선은 손가락, 마우스 또는 방향키로 움직일 수 있습니다.
              골목에서는 안경을 움직여 렌즈 안팎을 비교할 수 있습니다.
            </p>
            <p>
              색 효과 100%는 선택한 유형의 모델 예시이며, 중간 값은 원본을 섞은
              화면입니다.
            </p>
            <p>선택한 사진과 동영상은 이 탭에서만 임시 처리합니다.</p>
            <p>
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
            </p>
          </details>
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
