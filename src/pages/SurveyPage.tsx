import styled from 'styled-components';
import { createPortal } from 'react-dom';
import { useRecoilState, useRecoilValue, useSetRecoilState } from 'recoil';
import { surveySectionState, modalState } from '../features/survey/model/surveyAtom';
import NoiseFilter from '../shared/assets/icons/login/loginNoiseFilter.svg';
import TextLogo from '../shared/assets/icons/common/textLogo.svg?react';
import SurveyProficiencySection from '../features/survey/ui/SurveyProficiencySection';
import SurveyGenreSection from '../features/survey/ui/SurveyGenreSection';
import SurveyHeadcountSection from '../features/survey/ui/SurveyHeadcountSection';
import SurveyPreferenceSection from '../features/survey/ui/SurveyPreferenceSection';
import SurveyPositionSection from '../features/survey/ui/SurveyPositionSection';
import SurveyInfoSection from '../features/survey/ui/SurveyInfoSection';
import SurveyCompleteSection from '../features/survey/ui/SurveyCompleteSection';
import QuitModal from '../features/survey/ui/QuitModal';

function SurveyPage() {
  // 상태 관리
  const [surveySection,] = useRecoilState(surveySectionState);
  const setModal = useSetRecoilState(modalState);
  const isModalOpen = useRecoilValue(modalState);

  return (
    <PageWrapper>
      <StyledTextLogo/>

      {/* 숙련도 섹션 */}
      {(surveySection === "proficiency") && <SurveyProficiencySection />}

      {/* 장르 섹션 */}
      {(surveySection === "genre") && <SurveyGenreSection />}

      {/* 인원 섹션 */}
      {(surveySection === "headcount") && <SurveyHeadcountSection />}

      {/* 취향 섹션 */}
      {(surveySection === "preference") && <SurveyPreferenceSection />}

      {/* 포지션 섹션 */}
      {(surveySection === "position") && <SurveyPositionSection />}

      {/* 추가정보 섹션 */}
      {(surveySection === "info") && <SurveyInfoSection />}

      {/* 완료 섹션 */}
      {(surveySection === "complete") && <SurveyCompleteSection />}

      {/* 모달 표시 */}
      {/* PageWrapper의 z-index:0 안에 갇히면 헤더(3000) 아래로 깔려 body로 뺀다 (#528) */}
      {isModalOpen && createPortal(
        <ModalBackdrop onClick={(e) => { if (e.target === e.currentTarget) setModal(false); }}>
          <QuitModal />
        </ModalBackdrop>,
        document.body
      )}
    </PageWrapper>
  );
}

export default SurveyPage;

const PageWrapper = styled.div`
font-size: 0.75rem;
  width: 100%; // 100vw는 세로 스크롤바 폭만큼 넘쳐 가로 스크롤이 생김 (#491)
  min-height: calc(100vh - 2.375rem - 1px); // 가로 모드처럼 화면보다 카드가 길면 늘어나 위가 잘리지 않게 (#491)
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6.25em;
  position: relative;
  z-index: 0;
  
  background-color:hsla(231,100%,89%,1);
  background-image:
    radial-gradient(at 0% 49%, hsla(212,19%,78%,1) 0px, transparent 50%),
    radial-gradient(at 0% 100%, hsla(216,38%,77%,1) 0px, transparent 50%),
    radial-gradient(at 51% 100%, hsla(228,28%,65%,1) 0px, transparent 50%),
    radial-gradient(at 100% 100%, hsla(232,33%,55%,1) 0px, transparent 50%),
    radial-gradient(at 100% 44%, hsla(239,57%,59%,1) 0px, transparent 50%),
    radial-gradient(at 100% 0%, hsla(235,68%,66%,1) 0px, transparent 50%),
    radial-gradient(at 52% 0%, hsla(228,60%,81%,1) 0px, transparent 50%),
    radial-gradient(at 0% 0%, hsla(213,20%,80%,1) 0px, transparent 50%);

  &::after {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image: url(${NoiseFilter});
    background-repeat: repeat;
    background-size: cover;
    opacity: 0.5;
    pointer-events: none;
  }

  @media (max-width: 768px) {
    min-height: 100vh;
  }
`;

const StyledTextLogo = styled(TextLogo)`
  width: 35em;
  height: 15.125em;
  z-index: 1;

  @media (max-width: 768px) {
    display: none;
  }
`;

const ModalBackdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  z-index: 3500;
  width: 100vw;
  height: 100vh;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
`;
