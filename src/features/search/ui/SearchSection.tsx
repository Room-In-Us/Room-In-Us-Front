import { trackSearch } from '../../../shared/utils/analytics';
import styled from 'styled-components'
import SearchInput from '../../../shared/components/SearchInput';
import ContentCard from '../../../shared/components/ContentCard';
import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { getThemesAPI } from '../../../features/search/api/getSearchAPI';
import CustomPagination from '../../../shared/components/CustomPagination';
import useDevice from '../../../shared/hooks/useDevice';
import useDebouncedCallback from '../../../shared/hooks/useDebouncedCallback';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useRecoilState } from 'recoil';
import { searchKeywordState, searchPageState } from '../model/searchAtom';
import NoDataImg from '../../../shared/assets/images/common/noData/noDataImageLarge.png';
import Loading from '../../../shared/components/Loading';
import type { Location } from 'react-router-dom';
import type { ThemeResponse } from '../../../shared/types/theme';

type SearchNavigationState = { keyword?: string };

export default function SearchSection() {

  const { isMobile } = useDevice();

  const location: Location<SearchNavigationState | null> = useLocation();

  const keywordFromState = location.state?.keyword ?? '';
  const navigationType = useNavigationType();
  const submittedKeyword = useRef<string | null>(navigationType === 'PUSH' ? keywordFromState : null);
  // 새로 검색해 들어오면(PUSH) 넘겨받은 검색어, 뒤로 오면 화면 안에서 마지막으로 쓴 검색어·페이지를 쓴다.
  const [savedKeyword, setSavedKeyword] = useRecoilState(searchKeywordState);
  const isRestoring = useRef(navigationType !== 'PUSH' && savedKeyword !== null).current;
  const [keyword, setKeyword] = useState(isRestoring ? savedKeyword ?? '' : keywordFromState);
  const isTypingSearch = useRef(false);
  const requestGeneration = useRef(0);
  const requestContext = useRef<{ keyword: string } | null>(null);

  useLayoutEffect(() => {
    requestContext.current = { keyword };
    requestGeneration.current += 1;
    return () => {
      requestContext.current = null;
      requestGeneration.current += 1;
    };
  }, [keyword]);
  
  const [themes, setThemes] = useState<ThemeResponse[]>([]);
  // 응답을 받기 전에는 「검색 결과가 없습니다」·(0) 대신 로딩을 보여 준다(이전 결과가 있으면 그대로 둔다).
  const [loadedKeyword, setLoadedKeyword] = useState<string | null>(null);
  const isLoading = loadedKeyword !== keyword && themes.length === 0;

  const [currentPage, setCurrentPage] = useRecoilState(searchPageState);
  const itemsPerPage = isMobile ? 4 : 16;
  const adjustedTotalPages = Math.ceil(themes.length / itemsPerPage);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedThemes = themes.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    if (page < 1 || page > adjustedTotalPages) return;
    setCurrentPage(page);
  };

  const handleSearch = useCallback(async () => {
    const context = requestContext.current;
    if (!context || context.keyword !== keyword) return;
    // 헤더 검색(#446)처럼 앞뒤 공백을 지운다. 빈 검색어는 전체 검색이고, 공백만 있으면 요청하지 않는다.
    const query = keyword.trim();
    if (keyword && !query) {
      if (submittedKeyword.current === keyword) submittedKeyword.current = null;
      setLoadedKeyword(keyword);
      return;
    }
    const generation = ++requestGeneration.current;
    const isCurrent = () => requestContext.current === context
      && requestGeneration.current === generation && context.keyword === keyword;
    try {
      const data = await getThemesAPI({
        keyword: query || undefined,
        page: 1,
        size: 10000,
      });

      if (!isCurrent()) return;
      const results = data.contents || [];
      if (submittedKeyword.current === context.keyword) {
        submittedKeyword.current = null;
        trackSearch(query, results.length);
      }
      setThemes(results);
      setLoadedKeyword(keyword);
    } catch (error) {
      if (!isCurrent()) return;
      if (submittedKeyword.current === context.keyword) submittedKeyword.current = null;
      console.error('검색 실패:', error);
      setThemes([]);
      setLoadedKeyword(keyword);
    }
  }, [keyword]); 

  // 화면 안에서 바꾼 검색어를 보관하고, 검색어가 실제로 바뀔 때만 1페이지로 돌린다.
  useEffect(() => {
    setSavedKeyword(keyword);
  }, [keyword, setSavedKeyword]);

  const lastKeyword = useRef(keyword);
  useEffect(() => {
    if (!isRestoring) setCurrentPage(1);
  }, [isRestoring, setCurrentPage]);
  useEffect(() => {
    if (lastKeyword.current === keyword) return;
    lastKeyword.current = keyword;
    setCurrentPage(1);
  }, [keyword, setCurrentPage]);

  // 결과가 줄어 보관된 페이지가 범위를 넘으면 1페이지로 돌린다(결과를 받기 전 빈 목록일 때는 유지).
  useEffect(() => {
    if (themes.length > 0 && currentPage > adjustedTotalPages) setCurrentPage(1);
  }, [themes, currentPage, adjustedTotalPages, setCurrentPage]);

  const { debouncedCallback: debounceSearch, cancel: cancelSearch } = useDebouncedCallback(handleSearch);

  useEffect(() => {
    // 최초 진입과 명시적 검색은 즉시 실행하고, 입력 변경만 지연한다.
    if (!isTypingSearch.current || submittedKeyword.current === keyword) {
      handleSearch();
    } else {
      debounceSearch();
    }
    return cancelSearch;
  }, [keyword, handleSearch, debounceSearch, cancelSearch]);

  return (
    <Wrap>

      <SearchInput 
        type='text' 
        keyword={keyword} 
        setKeyword={(value) => {
          cancelSearch();
          requestGeneration.current += 1;
          isTypingSearch.current = true;
          submittedKeyword.current = null;
          setKeyword(value);
        }}
        onSearch={(value = keyword) => {
          if (requestContext.current?.keyword !== keyword) return;
          cancelSearch();
          submittedKeyword.current = value;
          if (value === keyword) {
            setCurrentPage(1);
            return handleSearch();
          }
          setKeyword(value);
        }}
      />

      <TextWrapper>
        <MainText>검색 결과</MainText>
        {!isLoading && <SubText>{'('}{themes.length}{')'}</SubText>}
      </TextWrapper>

      <ListWrapper>
      {isLoading ? (
        <Loading />
      ) : paginatedThemes.length === 0 ? (
        <NoDataWrapper>
          <img src={NoDataImg} alt="검색 결과 없음" />
          <NonDataTextWrapper>
            <NonDataText>검색 결과가 없습니다!</NonDataText>
            <NonDataText2>다른 키워드로 검색해보세요.</NonDataText2>
          </NonDataTextWrapper>
        </NoDataWrapper>
      ) : (
        paginatedThemes.map((theme, index) => (
          <ContentCard
            key={theme.themeId}
            data={theme}
            listName="검색결과"
            listPosition={startIndex + index + 1}
            type="search"
            headCount={2}
          />
        ))
      )}
      </ListWrapper>

      {themes.length > 0 && (
        <CustomPagination
          currentPage={currentPage}
          totalPages={adjustedTotalPages}
          onPageChange={handlePageChange}
        />
      )}

    </Wrap>
  )
}


const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 70rem;
  gap: 1.875rem;

  @media (max-width: 1024px) {
    width: 43.3125rem;
  }
  @media (max-width: 768px) {
    width: 20.9375rem;
    gap: 0.875rem;
    padding-bottom: 1.21875rem;
  }
`;

const TextWrapper = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.625rem;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    gap: 0.25rem;
  }
`;

const MainText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  text-align: center;
  font-family: Pretendard-ExtraBold;
  font-size: 1.375rem;

  @media (max-width: 1024px) {
    font-size: 1.03125rem;
  }
  @media (max-width: 768px) {
    font-size: 0.875rem;
  }
`;

const SubText = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  text-align: center;
  font-family: Pretendard-Regular;
  font-size: 1.375rem;

  @media (max-width: 1024px) {
    font-size: 1.03125rem;
  }
  @media (max-width: 768px) {
    font-family: Pretendard-Regular;
    font-size: 0.875rem;
  }
`;

const ListWrapper = styled.div`
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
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
    width: 25rem;
    
    @media (max-width: 768px) {
      width: 13.73rem;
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

const NonDataText2 = styled.div`
  color: var(--RIU_Monochrome-300, #696C7E);
  text-align: center;
  font-family: Pretendard-Medium;
  font-size: 1rem;

  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;
