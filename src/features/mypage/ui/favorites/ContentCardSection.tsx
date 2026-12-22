import styled from "styled-components"
import { getFavoriteThemesAPI } from "../../api/favoriteThemesAPI";
import ContentCard from "../../../../shared/components/ContentCard";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRecoilValue } from "recoil";
import { useLocation } from "react-router-dom";
import { headCountState } from "../../model/favoriteAtom";
import NoDataImg from "../../../../shared/assets/images/common/noData/noDataImageLarge.png";
import type { ThemeResponse } from "../../../../shared/types/theme";
import CustomPagination from "../../../../shared/components/CustomPagination";
import useDevice from "../../../../shared/hooks/useDevice";
import Loading from "../../../../shared/components/Loading";

export default function ContentCardSection() {

	// 인원수 필터 상태
	const headCount = useRecoilValue(headCountState);

	const [themeList, setThemeList] = useState<ThemeResponse[]>([]);
	// themeList의 가격이 몇 인 기준 응답인지. 인원을 바꾼 직후·조회 실패 때 옛 1인 가격에 새 인원을 곱하지 않게 한다 (#536)
	const [listHeadCount, setListHeadCount] = useState(headCount);

	// 페이지네이션 상태 (숙련도·장르 목록과 같은 개수, 페이지는 서버에서 나눠 받음)
	const { isMobile } = useDevice();
	const itemsPerPage = isMobile ? 4 : 16;
	const pageKey = `${headCount}-${itemsPerPage}`;
	// 보던 페이지는 기록 항목별 history state에 둔다. 상세에서 뒤로 오면 그 기록의 페이지로, 새로 들어오면 1페이지 (#517 방식) (#582)
	const location = useLocation();
	const savedPage: { key?: string; page?: number } | undefined = location.state?.favoritePage;
	const [currentPage, setCurrentPage] = useState(() => (savedPage?.key === pageKey && savedPage.page) || 1);
	const [totalPages, setTotalPages] = useState(1);
	const sectionTopRef = useRef<HTMLDivElement>(null);
	const lastPageKey = useRef(pageKey);

	// 응답을 받기 전에는 「찜한 방탈출이 없습니다」 대신 로딩을 보여 준다.
	// 찜 해제가 끝나면 reloadCount를 올려 지금 페이지를 다시 받는다 (#529)
	const [reloadCount, setReloadCount] = useState(0);
	const pendingUnlikes = useRef(new Set<ThemeResponse['themeId']>());
	const unlikedSinceReload = useRef(false);
	const requestKey = `${pageKey}-${currentPage}-${reloadCount}`;
	const [settledKey, setSettledKey] = useState<string>();

	const requestGeneration = useRef(0);
	const requestContext = useRef({ headCount, currentPage, itemsPerPage });

	useLayoutEffect(() => {
		requestContext.current = { headCount, currentPage, itemsPerPage };
		requestGeneration.current += 1;
		return () => { requestGeneration.current += 1; };
	}, [headCount, currentPage, itemsPerPage]);

	const setLiked = (themeId: ThemeResponse['themeId'], isLiked: boolean) => {
		setThemeList(prevList => prevList.map(item =>
			item.themeId === themeId
			? { ...item, isLiked }
			: item
		));
	};

	// 해제한 카드는 바로 숨기고, 해제 API가 끝나면 지금 페이지를 다시 받아 빈 칸을 채운다. 실패하면 카드를 되살린다.
	// 연달아 해제하면 마지막 해제가 끝났을 때 한 번만 다시 받는다.
	const handleUnlike = (themeId: ThemeResponse['themeId'], request: Promise<unknown>) => {
		pendingUnlikes.current.add(themeId);
		setLiked(themeId, false);
		const settle = (succeeded: boolean) => {
			pendingUnlikes.current.delete(themeId);
			if (succeeded) unlikedSinceReload.current = true;
			else setLiked(themeId, true);
			if (pendingUnlikes.current.size === 0 && unlikedSinceReload.current) {
				unlikedSinceReload.current = false;
				setReloadCount(count => count + 1);
			}
		};
		request.then(() => settle(true), () => settle(false));
	};

	useEffect(() => {
		// 인원수·페이지 크기가 바뀌면 1페이지부터 다시 받는다 (옛 페이지로 한 번 더 요청하지 않음)
		if (lastPageKey.current !== pageKey) {
			lastPageKey.current = pageKey;
			if (currentPage !== 1) {
				setCurrentPage(1);
				return;
			}
		}
		let active = true;
		const generation = ++requestGeneration.current;
		const isCurrent = () => active && requestGeneration.current === generation
			&& requestContext.current.headCount === headCount
			&& requestContext.current.currentPage === currentPage
			&& requestContext.current.itemsPerPage === itemsPerPage;
		const fetchData = async () => {
			try {
				const response = await getFavoriteThemesAPI(headCount, currentPage, itemsPerPage);
				if (!isCurrent()) return;
				setSettledKey(requestKey);
				setListHeadCount(headCount);
				// 아직 해제 중인 카드는 다시 받은 목록에서도 숨긴다
				setThemeList(response.contents.map(item =>
					pendingUnlikes.current.has(item.themeId) ? { ...item, isLiked: false } : item
				));
				// 찜 해제로 마지막 페이지가 사라졌으면 남은 마지막 페이지로 옮긴다
				const lastPage = Math.max(response.totalPages || 1, 1);
				setTotalPages(lastPage);
				if (currentPage > lastPage) setCurrentPage(lastPage);

				const initialLikes: Record<ThemeResponse['themeId'], boolean> = {};
				response.contents.forEach(item => {
					initialLikes[item.themeId] = true;
				});
			} catch (error) {
				if (!isCurrent()) return;
				setSettledKey(requestKey);
				console.error('좋아요한 방탈출 목록 데이터를 불러오는 중 오류 발생:', error);
			}
		};
		fetchData();
		return () => { active = false; };
	}, [headCount, currentPage, itemsPerPage, pageKey, requestKey]);

	// navigate(replace)는 화면을 다시 그리므로 라우터 기록 형태는 두고 usr만 바꾼다 (#517과 같음)
	useEffect(() => {
		const historyState = window.history.state;
		window.history.replaceState({ ...historyState, usr: { ...historyState?.usr, favoritePage: { key: pageKey, page: currentPage } } }, '');
	}, [pageKey, currentPage]);

	const handlePageChange = (page: number) => {
		if (page < 1 || page > totalPages) return;
		setCurrentPage(page);
	};

	const visibleThemeList = themeList.filter((item) => item.isLiked !== false);
	// 바꾼 인원의 응답을 기다리는 중이면 옛 인원 목록 대신 로딩. 실패하면 옛 인원 기준 그대로 보여 준다
	const waitingHeadCount = listHeadCount !== headCount && settledKey !== requestKey;

	return (
		<Wrapper ref={sectionTopRef}>
			{waitingHeadCount || visibleThemeList.length === 0 && (settledKey !== requestKey || pendingUnlikes.current.size > 0) ? (
				<Loading />
			) : visibleThemeList.length === 0 ? (
			<NoDataWrapper>
			<img src={NoDataImg} alt="찜한 방탈출 없음" />
			<NonDataTextWrapper>
				<NonDataText>아직 찜한 방탈출이 없습니다.</NonDataText>
			</NonDataTextWrapper>
			</NoDataWrapper>
			) : (
				<ListWrapper>
				{visibleThemeList.map((items, index) => (
					<ContentCard
						listName="찜한테마"
						listPosition={(currentPage - 1) * itemsPerPage + index + 1}
						key={items.themeId}
						data={{ ...items, price: items.price != null ? items.price * listHeadCount : null }}
						headCount={listHeadCount}
						onUnlike={handleUnlike}
					/>
				))}
				</ListWrapper>
			)}

			{/* 페이지네이션 (한 페이지 카드를 모두 해제해도 다른 페이지로 갈 수 있게 유지) */}
			{(visibleThemeList.length > 0 || totalPages > 1) && (
				<CustomPagination
					currentPage={currentPage}
					totalPages={totalPages}
					onPageChange={handlePageChange}
					scrollTargetRef={sectionTopRef}
				/>
			)}
		</Wrapper>
	)
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  align-self: stretch;
  gap: 1.875rem;

  @media (max-width: 1024px) {
    gap: 1.40625rem;
  }
  @media (max-width: 768px) {
    gap: 0.625rem;
  }
`;

// 숙련도·장르 목록(LevelContentSection) ListWrapper와 같은 배치
const ListWrapper = styled.div`
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;

  @media (max-width: 1024px) {
    gap: 0.9375rem;
    justify-content: space-between;
  }
  @media (max-width: 768px) {
    gap: 0.625rem;
    justify-content: center;
  }
`;

const NoDataWrapper = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 4rem 0;
  gap: 1.25em;

  img {
    width: 16rem;
    
    @media (max-width: 768px) {
      width: 10rem;
    }
  }
`;

const NonDataTextWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
`;

const NonDataText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  text-align: center;
  font-family: Pretendard-ExtraBold;
  font-size: 1.125rem;

  @media (max-width: 768px) {
    font-size: 1rem;
  }
`;
