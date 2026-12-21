import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { navigateBackWithinApp } from "../../shared/utils/navigation";
import LeftArrow from '../../shared/assets/icons/common/arrow/leftArrow.svg?react';
import ReviewDropDown from '../../features/mypage/ui/reviews/ReviewDropDown';
import ReviewCardSection from '../../features/mypage/ui/reviews/ReviewCardSection';
import useDevice from '../../shared/hooks/useDevice';

function ReviewsPage() {
  const navigate = useNavigate();

  const { isMobile } = useDevice();

  return (
    <PageWrapper>
      <ContentWrapper>
        {/* 뒤로가기 버튼 */}
        {!isMobile && (
          <BackButtonWrapper type="button" aria-label="뒤로 가기" onClick={() => navigateBackWithinApp(navigate, '/mypage')}>
            <StyledLeftArrow />
          </BackButtonWrapper>
        )}

        {/* 타이틀 영역 */}
        <TitleWrapper>
          <Title>내가 작성한 후기</Title>
          <SubText>방탈출 예약을 쉽고 편리하게 도와주는 루미너스입니다 {':)'}</SubText>
        </TitleWrapper>

        {/* 드롭다운 영역 */}
        <ReviewDropDown />

        {/* 후기 조회 영역 */}
        <ReviewCardSection />
      </ContentWrapper>
    </PageWrapper>
  );
}

export default ReviewsPage;

// CSS
const PageWrapper = styled.div`
  margin-top: 5.625rem; // 헤더높이
  width: 100%; // 100vw는 세로 스크롤바 폭만큼 넘쳐 가로 스크롤이 생김 (#491)
  display: flex;
  justify-content: center;
  align-items: center;
  padding-bottom: 1.875em;
`;

const ContentWrapper = styled.div`
  width: 36.25rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2.5rem;

  @media (max-width: 768px) {
    padding: 0em 0.875em;
    gap: 1.25em;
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
  color: var(--RIU_Primary-100, #718ff2);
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
