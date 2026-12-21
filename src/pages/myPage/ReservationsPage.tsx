import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { navigateBackWithinApp } from "../../shared/utils/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import LeftArrow from "../../shared/assets/icons/common/arrow/leftArrow.svg?react";
import useDevice from "../../shared/hooks/useDevice";
import CalendarSection from "../../features/mypage/ui/reservations/CalendarSection";
import ScheduleSection from "../../features/mypage/ui/reservations/ScheduleSection";
import { useRecoilValue, useSetRecoilState } from "recoil";
import { reviewModalState, selectedThemeDataState } from "../../features/themeDetail/model/reviewAtom";
import ReviewWriteModal from "../../features/review/ui/ReviewWriteModal";
import { scheduleModalState } from "../../features/schedule/modal/scheduleAtom";
import { calendarMonthState } from "../../features/mypage/model/reservationAtom";

function ReservationsPage() {
  const navigate = useNavigate();

  const { isMobile } = useDevice();

  const isModalOpen = useRecoilValue(reviewModalState);
  const selectedThemeData = useRecoilValue(selectedThemeDataState);
  const setScheduleModalState = useSetRecoilState(scheduleModalState);
  const setCalendarMonth = useSetRecoilState(calendarMonthState);

  // 들어올 때마다 달력을 이번 달로. 전에 보던 달이나 탭을 연 날의 달이 남지 않게 한다 (#536)
  // 달을 맞춘 뒤에 달력·일정을 그려서 옛 달 예약을 한 번 더 조회하지 않는다
  const [isMonthReady, setIsMonthReady] = useState(false);
  useLayoutEffect(() => {
    setCalendarMonth(new Date());
    setIsMonthReady(true);
  }, [setCalendarMonth]);

  useEffect(() => {
    setScheduleModalState({ isOpen: false, mode: "add", reservation: null });
    // 화면을 떠날 때도 닫음. 안 닫으면 뒤로가기한 앞 화면에서 수정 모달이 그대로 열림 (#501)
    return () => setScheduleModalState(prev => prev.isOpen ? { ...prev, isOpen: false } : prev);
  }, [setScheduleModalState]);

  return (
    <PageWrapper>
      <ContentWrapper>
        {/* 뒤로가기 버튼 */}
        {!isMobile && (
        <BackButtonWrapper type="button" aria-label="뒤로 가기" onClick={() => navigateBackWithinApp(navigate, '/mypage')}>
          <StyledLeftArrow/>
        </BackButtonWrapper>
        )}

        {/* 타이틀 영역 */}
        <TitleWrapper>
          <Title>예약한 방탈출 관리</Title>
          <SubText>방탈출 예약을 쉽고 편리하게 도와주는 루미너스입니다 {':)'}</SubText>
        </TitleWrapper>

        {isMonthReady && (
          <>
            {/* 캘린더 영역 */}
            <CalendarSection />

            {/* 일정 관리 영역 */}
            <ScheduleSection />
          </>
        )}

        {/* 모달 전역 렌더링 */}
        {isModalOpen && selectedThemeData && (
          <ModalBackdrop>
            <ReviewWriteModal themeData={{...selectedThemeData.data, img: selectedThemeData.img,}} />
          </ModalBackdrop>
        )}

      </ContentWrapper>
    </PageWrapper>
  )
}

export default ReservationsPage;

// CSS
const PageWrapper = styled.div`
  margin-top: 5.625rem; // 헤더높이
  width: 100%; // 100vw는 세로 스크롤바 폭만큼 넘쳐 가로 스크롤이 생김 (#491)
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 1.875em;
`;

const ContentWrapper = styled.div`
  width: 36.25rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2.5rem;

  @media (max-width: 768px) {
    width: 21.6875em;
    padding: 0em 0.875em;
    gap: 1.875em;
  }
`;

const BackButtonWrapper = styled.button`
  padding: 0;
  border: 0;
  background: transparent;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  cursor: pointer;
`;

const StyledLeftArrow = styled(LeftArrow)`
  width: 1.25rem;
  height: 1.25rem;

  path {
    fill: var(--RIU_Monochrome-200, #717486);
  }
`;

const TitleWrapper = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.625em;
`;

const Title = styled.div`
  color: var(--RIU_Primary-100, #718FF2);
  font-family: Pretendard-Bold;
  font-size: 1.5em;
  
  @media (max-width: 768px) {
    font-size: 1.125em;
  }
`;

const SubText = styled.div`
  color: var(--RIU_Monochrome-200, #717486);
  font-family: Pretendard-Medium;
  font-size: 1em;

  @media (max-width: 768px) {
    font-size: 0.75em;
  }
`;

const ModalBackdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  z-index: 3500;
  width: 100vw;
  height: 100vh;
  height: 100dvh; // 주소창이 보일 때도 모달이 보이는 영역 가운데에 오도록
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
`;
