import { track } from '../shared/utils/analytics';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import styled, { css } from 'styled-components';
import ThumbnailImg from '../shared/assets/images/common/thumbnailImg.png';
import ShareIcon from '../shared/assets/icons/themeDetail/shareIcon.svg?react';
import DownloadIcon from '../shared/assets/icons/common/downloadIcon.svg?react';
import CopyIcon from '../shared/assets/icons/location/copyIcon.svg?react';
import CloseIcon from '../shared/assets/icons/common/cancelIcon.svg?react';
import WatermarkLogo from '../shared/assets/icons/landing/landingTextLogo1.svg?react';
import { formatDateToDot, mapReviewRecommendedHeadcount, reviewEnumConversion } from '../shared/utils/dataUtils';
import { exportReviewImage, toProxyImageUrl } from '../features/review/lib/reviewShareImage';
import NotFoundPage from './NotFoundPage';
import useBodyScrollLock from '../shared/hooks/useBodyScrollLock';

import type { ChangeEvent } from 'react';
import type { Location } from 'react-router-dom';
import type { MyReviewListItem, ThemeReservationResponse } from '../features/mypage/api/types';
import type { ReviewDraftState } from '../features/themeDetail/model/reviewAtom';
import useDialogFocus from '../shared/hooks/useDialogFocus';

type TemplateId = 'center-badge' | 'bottom-record' | 'poster' | 'corner-stamp' | 'date-card' | 'minimal' | 'score-grid' | 'film';
const templateCodes: Record<TemplateId, string> = {
  'center-badge': 'center_badge',
  'bottom-record': 'bottom_record',
  poster: 'poster',
  'corner-stamp': 'corner_stamp',
  'date-card': 'date_card',
  minimal: 'minimal',
  'score-grid': 'score_grid',
  film: 'film_log',
};

type ShareMessageTone = 'default' | 'success' | 'error';
type ShareVariant = 'instagram' | 'download';
type ActiveProps = { $active: boolean };
type CompactProps = { $compact?: boolean };

// 목록 공유·저장 완료 공유에서 전달하는 화면 데이터이며 API 응답 DTO와 구분한다.
type ReviewShareData = Pick<MyReviewListItem,
  'themeName' | 'storeName' | 'satisfactionLevel' | 'review' | 'playedAt'
  | 'isEscaped' | 'remainingTime' | 'usedHint' | 'participantCnt'>
  & Partial<Pick<ReviewDraftState, 'participantList' | 'minRecommendedHeadcount' | 'maxRecommendedHeadcount' | 'img'>>
  & { thumbnailUrl?: string; themeImg?: ThemeReservationResponse['themeImg'] };
type ReviewShareNavigationState = { themeId?: MyReviewListItem['themeId']; reviewData?: ReviewShareData | null };
type ShareDisplayData = {
  themeName: ReviewShareData['themeName'];
  storeName: ReviewShareData['storeName'];
  review: string;
  playedAt: string;
  remainingTime: string;
  result: string;
  usedHint: string;
  satisfaction: string;
  participantCount: string;
  recommendedHeadcount: string;
};
type TemplateContentProps = { templateId: TemplateId; data: ShareDisplayData; backgroundImage: string; compact?: boolean };
type ShareOperation = { generation: number };
const CONTEXT_IMAGE_DELAY_MS = 400;

const TEMPLATE_THUMB_SIZE = 96;

const templates: { id: TemplateId; name: string; description: string }[] = [
  {
    id: 'center-badge',
    name: '센터 배지',
    description: '테마명과 총평을 정중앙에 압축',
  },
  {
    id: 'bottom-record',
    name: '하단 기록',
    description: '사진은 크게, 기록은 하단에 안정적으로',
  },
  {
    id: 'poster',
    name: '포스터',
    description: '방탈출 포스터처럼 강한 제목형',
  },
  {
    id: 'corner-stamp',
    name: '코너 스탬프',
    description: '사진 위에 붙인 작은 엽서 카드',
  },
  {
    id: 'date-card',
    name: '날짜 카드',
    description: '방문일과 탈출 결과를 선명하게',
  },
  {
    id: 'minimal',
    name: '미니멀',
    description: '사진 감상을 방해하지 않는 얇은 정보',
  },
  {
    id: 'score-grid',
    name: '스코어 그리드',
    description: '별점, 힌트, 인원 정보를 한 번에',
  },
  {
    id: 'film',
    name: '필름 로그',
    description: '상하단 필름 프레임으로 기록감 강조',
  },
];

function getRawReviewThemeImageUrl(reviewData: ReviewShareData | null): string {
  return reviewData?.thumbnailUrl || reviewData?.img || reviewData?.themeImg || ThumbnailImg;
}

function getReviewThemeImageUrl(reviewData: ReviewShareData | null): string {
  return toProxyImageUrl(getRawReviewThemeImageUrl(reviewData));
}

function ReviewSharePage() {
  const { state }: Location<ReviewShareNavigationState | null> = useLocation();
  const previewRef = useRef<HTMLDivElement>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>(templates[0].id);
  const [uploadedImage, setUploadedImage] = useState('');
  const [backgroundMode, setBackgroundMode] = useState<'theme' | 'upload'>('theme');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isSharePending, setIsSharePending] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [shareMessageTone, setShareMessageTone] = useState<ShareMessageTone>('default');
  const [previewSceneSize, setPreviewSceneSize] = useState(0);
  // 우클릭 「이미지 복사·저장」용 PNG. 마우스를 미리보기에 올렸을 때부터만 만들어 모바일엔 비용이 없다.
  const [wantsContextImage, setWantsContextImage] = useState(false);
  const [contextImageUrl, setContextImageUrl] = useState('');

  const selected = templates.find((template) => template.id === selectedTemplate) ?? templates[0];
  const reviewData = state?.reviewData ?? null;
  const rawThemeImageUrl = getRawReviewThemeImageUrl(reviewData);
  const proxiedThemeImageUrl = getReviewThemeImageUrl(reviewData);
  const [themeImageUrl, setThemeImageUrl] = useState(proxiedThemeImageUrl);
  const backgroundImage = backgroundMode === 'upload' && uploadedImage ? uploadedImage : themeImageUrl;
  const templatePreviewSize = previewSceneSize || 1;
  const templatePreviewScale = TEMPLATE_THUMB_SIZE / templatePreviewSize;
  const exportContext = useMemo(() => ({
    reviewData, selectedTemplate, backgroundMode, uploadedImage, backgroundImage,
  }), [reviewData, selectedTemplate, backgroundMode, uploadedImage, backgroundImage]);
  const currentExportContext = useRef<typeof exportContext | null>(null);
  const exportGeneration = useRef(0);
  const pendingExport = useRef<ShareOperation | null>(null);

  useLayoutEffect(() => {
    currentExportContext.current = exportContext;
    exportGeneration.current += 1;
    pendingExport.current = null;
    setIsSharePending(false);
    setShareMessage('');
    setShareMessageTone('default');
    return () => {
      currentExportContext.current = null;
      exportGeneration.current += 1;
      pendingExport.current = null;
    };
  }, [exportContext]);

  const beginExport = (): ShareOperation | null => {
    if (currentExportContext.current !== exportContext || pendingExport.current) return null;
    const operation = { generation: ++exportGeneration.current };
    // state가 렌더링되기 전의 연속 클릭도 같은 잠금을 사용한다.
    pendingExport.current = operation;
    setIsSharePending(true);
    return operation;
  };

  const isCurrentExport = (operation: ShareOperation) => currentExportContext.current === exportContext
    && exportGeneration.current === operation.generation && pendingExport.current === operation;

  const finishExport = (operation: ShareOperation) => {
    if (!isCurrentExport(operation)) return;
    pendingExport.current = null;
    setIsSharePending(false);
  };

  const displayData = useMemo<ShareDisplayData | null>(() => {
    if (!reviewData) return null;
    const memberCount = Array.isArray(reviewData.participantList)
      ? reviewData.participantList.length
      : reviewData.participantCnt;
    // 후기 상세와 같이 탈출 성공일 때만 남은 시간 표기 (#490)
    const remainingTime = reviewData.isEscaped === true ? formatRemainingTime(reviewData.remainingTime) : '-';
    const result = reviewData.isEscaped == null ? '-' : reviewData.isEscaped ? '탈출 성공' : '탈출 실패';
    const satisfaction =
      typeof reviewData.satisfactionLevel === 'number' && !Number.isNaN(reviewData.satisfactionLevel)
        ? reviewData.satisfactionLevel.toFixed(1)
        : '-';

    return {
      themeName: reviewData.themeName,
      storeName: reviewData.storeName,
      review: reviewEnumConversion(reviewData.review),
      playedAt: formatDateToDot(reviewData.playedAt),
      remainingTime,
      result,
      usedHint: reviewData.usedHint === null || reviewData.usedHint === undefined ? '-' : `${reviewData.usedHint} hint`,
      satisfaction,
      participantCount: memberCount ? `${memberCount}인` : '-',
      recommendedHeadcount: mapReviewRecommendedHeadcount(
        reviewData.minRecommendedHeadcount,
        reviewData.maxRecommendedHeadcount,
      ),
    };
  }, [reviewData]);

  useEffect(() => {
    setThemeImageUrl(proxiedThemeImageUrl);
  }, [proxiedThemeImageUrl]);

  useLayoutEffect(() => {
    const previewNode = previewRef.current;

    if (!previewNode) {
      return undefined;
    }

    const updatePreviewSceneSize = () => {
      const nextSize = previewNode.getBoundingClientRect().width;

      if (!nextSize) {
        return;
      }

      setPreviewSceneSize((prevSize) => (Math.abs(prevSize - nextSize) < 0.5 ? prevSize : nextSize));
    };

    updatePreviewSceneSize();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updatePreviewSceneSize);

      return () => {
        window.removeEventListener('resize', updatePreviewSceneSize);
      };
    }

    const resizeObserver = new ResizeObserver(updatePreviewSceneSize);
    resizeObserver.observe(previewNode);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!wantsContextImage || !displayData) return undefined;
    let cancelled = false;
    let objectUrl = '';
    // 템플릿·사진이 바뀌면 이전 이미지는 지우고, 잠깐 기다린 뒤 한 번만 다시 만든다.
    setContextImageUrl('');
    const timer = window.setTimeout(() => {
      if (!previewRef.current) return;
      exportReviewImage(previewRef.current, () => !cancelled).then((blob) => {
        if (!blob || cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setContextImageUrl(objectUrl);
      }, () => {
        // 만들지 못하면 우클릭 메뉴만 안 나올 뿐이라 조용히 넘어간다.
      });
    }, CONTEXT_IMAGE_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [wantsContextImage, exportContext, displayData]);

  useEffect(() => {
    return () => {
      if (uploadedImage) URL.revokeObjectURL(uploadedImage);
    };
  }, [uploadedImage]);

  // 공유 모달이 열린 동안 뒤 화면 스크롤 잠금, ESC로 닫기 (#538)
  useBodyScrollLock(isShareModalOpen);
  const shareDialog = useDialogFocus(isShareModalOpen);
  const handleEscape = useRef(() => {});
  useEffect(() => {
    if (!isShareModalOpen) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') handleEscape.current(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isShareModalOpen]);

  // 화면 이동 때 넘겨받은 후기가 없으면(새로고침·주소 직접 입력·링크 공유) 예시 대신 404 (#461)
  if (!displayData) return <NotFoundPage />;

  const handleThemeImageError = (failedUrl: string) => {
    setThemeImageUrl(current => {
      if (current !== failedUrl) return current;
      return current !== rawThemeImageUrl && rawThemeImageUrl && rawThemeImageUrl !== ThumbnailImg
        ? rawThemeImageUrl
        : ThumbnailImg;
    });
  };

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // 같은 사진을 다시 골라도 change가 오게 비움 (#538)
    if (!file) return;

    const nextUrl = URL.createObjectURL(file);
    setUploadedImage((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setBackgroundMode('upload');
  };

  const updateShareMessage = (message: string, tone: ShareMessageTone = 'default') => {
    setShareMessage(message);
    setShareMessageTone(tone);
  };

  const handleOpenShareModal = () => {
    updateShareMessage('지원 기기에서는 바로 공유할 수 있고, 그렇지 않으면 다운로드로 이어져요.');
    setIsShareModalOpen(true);
  };

  const handleCloseShareModal = () => {
    if (currentExportContext.current !== exportContext || pendingExport.current) return;
    setIsShareModalOpen(false);
    updateShareMessage('');
  };
  handleEscape.current = handleCloseShareModal;

  const exportCurrentPreview = async (operation: ShareOperation) => {
    if (!isCurrentExport(operation)) return null;
    if (!previewRef.current) {
      throw new Error('공유할 미리보기를 찾을 수 없습니다.');
    }

    return exportReviewImage(previewRef.current, () => isCurrentExport(operation));
  };

  const trackExport = (method: 'native_share' | 'download' | 'copy', result: 'success' | 'fail') => {
    if (state?.themeId == null) return;
    track('review_share_export', { theme_id: state.themeId, template_name: templateCodes[selectedTemplate], method, result });
  };

  const handleImageDownload = async () => {
    const operation = beginExport();
    if (!operation) return;
    updateShareMessage('이미지를 만드는 중이에요.', 'default');

    try {
      const blob = await exportCurrentPreview(operation);
      if (!blob || !isCurrentExport(operation)) return;
      downloadBlob(blob, createShareFileName(displayData.themeName, selectedTemplate));
      if (!isCurrentExport(operation)) return;
      trackExport('download', 'success');
      updateShareMessage('이미지를 다운로드했어요.', 'success');
    } catch (error) {
      if (!isCurrentExport(operation)) return;
      trackExport('download', 'fail');
      console.error('[ReviewSharePage] 이미지 다운로드 실패:', error);
      const shareError = error != null && (typeof error === 'object' || typeof error === 'function') ? error : {};
      updateShareMessage(
        'message' in shareError && shareError.message === 'REVIEW_IMAGE_UNAVAILABLE'
          ? '사진을 불러오지 못했어요. 다시 시도하거나 사진 업로드로 다른 이미지를 선택해 주세요.'
          : '이미지 다운로드에 실패했어요. 잠시 후 다시 시도해 주세요.',
        'error',
      );
    } finally {
      finishExport(operation);
    }
  };

  const handleImageCopy = async () => {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      updateShareMessage('이 브라우저에서는 이미지 복사를 지원하지 않아요. 이미지 다운로드를 이용해 주세요.', 'error');
      return;
    }
    const operation = beginExport();
    if (!operation) return;
    updateShareMessage('이미지를 만드는 중이에요.', 'default');
    let exportError: unknown;
    // Safari는 사용자 제스처 안에서 write를 호출해야 하므로 완성된 Blob 대신 Promise를 바로 넘긴다.
    const blobPromise = exportCurrentPreview(operation).then((blob) => {
      if (!blob) throw new Error('REVIEW_IMAGE_EXPORT_CANCELLED');
      return blob;
    }, (error: unknown) => {
      exportError = error;
      throw error;
    });
    blobPromise.catch(() => {});

    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
      if (!isCurrentExport(operation)) return;
      trackExport('copy', 'success');
      updateShareMessage('이미지를 복사했어요. 원하는 곳에 붙여 넣어 주세요.', 'success');
    } catch (error) {
      if (!isCurrentExport(operation)) return;
      trackExport('copy', 'fail');
      console.error('[ReviewSharePage] 이미지 복사 실패:', exportError ?? error);
      const copyError = exportError != null && typeof exportError === 'object' ? exportError : {};
      updateShareMessage(
        'message' in copyError && copyError.message === 'REVIEW_IMAGE_UNAVAILABLE'
          ? '사진을 불러오지 못했어요. 다시 시도하거나 사진 업로드로 다른 이미지를 선택해 주세요.'
          : '이미지를 복사하지 못했어요. 이미지 다운로드를 이용해 주세요.',
        'error',
      );
    } finally {
      finishExport(operation);
    }
  };

  const handleInstagramStoryShare = async () => {
    const operation = beginExport();
    if (!operation) return;
    let method: 'native_share' | 'download' = 'native_share';
    updateShareMessage('공유를 준비하고 있어요.', 'default');

    try {
      const blob = await exportCurrentPreview(operation);
      if (!blob || !isCurrentExport(operation)) return;
      const shareFile = new File([blob], createShareFileName(displayData.themeName, selectedTemplate), {
        type: 'image/png',
      });

      if (navigator.share && navigator.canShare?.({ files: [shareFile] })) {
        await navigator.share({
          files: [shareFile],
          title: `${displayData.themeName} 후기 공유`,
          text: 'ROOM IN US에서 만든 후기 이미지를 공유해 보세요.',
        });
        if (!isCurrentExport(operation)) return;
        trackExport('native_share', 'success');
        updateShareMessage('공유 메뉴가 열렸어요. 원하는 앱을 선택해 주세요.', 'success');
        return;
      }

      method = 'download';
      downloadBlob(blob, shareFile.name);
      if (!isCurrentExport(operation)) return;
      trackExport('download', 'success');
      updateShareMessage('이 기기에서는 직접 공유가 어려워 먼저 이미지를 저장했어요.', 'default');
    } catch (error) {
      if (!isCurrentExport(operation)) return;
      const shareError = error != null && (typeof error === 'object' || typeof error === 'function') ? error : {};
      trackExport(method, 'fail');
      if ('name' in shareError && shareError.name === 'AbortError') {
        updateShareMessage('공유가 취소되었어요.', 'default');
      } else if ('message' in shareError && shareError.message === 'REVIEW_IMAGE_UNAVAILABLE') {
        updateShareMessage(
          '사진을 불러오지 못했어요. 다시 시도하거나 사진 업로드로 다른 이미지를 선택해 주세요.',
          'error',
        );
      } else {
        console.error('[ReviewSharePage] 인스타 공유 실패:', error);
        updateShareMessage('공유를 준비하지 못했어요. 이미지 다운로드를 이용해 주세요.', 'error');
      }
    } finally {
      finishExport(operation);
    }
  };

  return (
    <PageWrapper>
      <Toolbar>
        <TitleGroup>
          <Title>방탈출 후기 템플릿</Title>
          <SubTitle>
            내 후기 정보를 템플릿에 얹어 공유 이미지처럼 확인할 수 있어요.
          </SubTitle>
        </TitleGroup>
        <ActionGroup>
          <SegmentedControl>
            <SegmentButton
              type="button"
              $active={backgroundMode === 'theme'}
              onClick={() => setBackgroundMode('theme')}
            >
              테마 사진
            </SegmentButton>
            {/* 올린 사진이 있고 테마 사진을 보는 중이면 파일 선택창 없이 그 사진으로 돌아감(#538). 올린 사진을 보는 중이면 사진 바꾸기 (#606) */}
            <UploadButton
              $active={backgroundMode === 'upload'}
              onClick={(event) => {
                if (!uploadedImage || backgroundMode === 'upload') return;
                event.preventDefault(); // 버튼을 덮은 파일 입력칸이 선택창을 열지 않게
                setBackgroundMode('upload');
              }}
            >
              사진 업로드
              <FileInput type="file" accept="image/*" onChange={handleUpload} />
            </UploadButton>
          </SegmentedControl>
          <ShareButton type="button" onClick={handleOpenShareModal}>
            <StyledShareIcon />
            공유하기
          </ShareButton>
        </ActionGroup>
      </Toolbar>

      <Workspace>
        <PreviewPanel>
          <PreviewHeader>
            <PanelLabel>미리보기</PanelLabel>
            <TemplateName>{selected.name}</TemplateName>
          </PreviewHeader>
          <PreviewFrame onPointerEnter={(event) => { if (event.pointerType === 'mouse') setWantsContextImage(true); }}>
          <RecordCanvas ref={previewRef}>
            <CanvasBackgroundImage
              src={backgroundImage}
              alt=""
              draggable="false"
              onError={backgroundMode === 'theme' ? () => handleThemeImageError(backgroundImage) : undefined}
            />
            <CanvasShade />
            <Overlay $template={selectedTemplate}>
              <TemplateContent templateId={selectedTemplate} data={displayData} backgroundImage={backgroundImage} />
            </Overlay>
            <Watermark aria-hidden="true" />
          </RecordCanvas>
          {contextImageUrl && <ContextImage src={contextImageUrl} alt="후기 공유 이미지" draggable="false" />}
          </PreviewFrame>
        </PreviewPanel>

        <TemplatePanel>
          <PanelLabel>템플릿</PanelLabel>
          <TemplateGrid>
            {templates.map((template) => (
              <TemplateButton
                key={template.id}
                type="button"
                $active={selectedTemplate === template.id}
                onClick={() => {
                  if (state?.themeId != null) {
                    track('review_template_select', { theme_id: state.themeId, template_name: templateCodes[template.id] });
                  }
                  setSelectedTemplate(template.id);
                }}
              >
                <TemplateThumb>
                  <TemplateThumbScene $sceneSize={templatePreviewSize} $scale={templatePreviewScale}>
                    <CanvasBackgroundImage
                      src={backgroundImage}
                      alt=""
                      draggable="false"
                      onError={backgroundMode === 'theme' ? () => handleThemeImageError(backgroundImage) : undefined}
                    />
                    <CanvasShade />
                    <Overlay $template={template.id}>
                      <TemplateContent templateId={template.id} data={displayData} backgroundImage={backgroundImage} />
                    </Overlay>
                  </TemplateThumbScene>
                </TemplateThumb>
                <TemplateMeta>
                  <TemplateTitle>{template.name}</TemplateTitle>
                  <TemplateDescription>{template.description}</TemplateDescription>
                </TemplateMeta>
              </TemplateButton>
            ))}
          </TemplateGrid>
        </TemplatePanel>
      </Workspace>

      {isShareModalOpen && (
        <ModalBackdrop onClick={handleCloseShareModal}>
          <ShareModal {...shareDialog} onClick={(event) => event.stopPropagation()}>
            <ModalTop>
              <ModalHeader>
                <ModalTitle>후기 공유</ModalTitle>
                <ModalDescription>
                  현재 선택한 템플릿을 이미지로 <span style={{ whiteSpace: 'nowrap' }}>저장·복사하거나,</span>{' '}
                  <br />
                  다른 앱으로 바로 공유할 수 있어요.
                </ModalDescription>
              </ModalHeader>
              <ModalCloseButton type="button" aria-label="닫기" onClick={handleCloseShareModal} disabled={isSharePending}>
                <StyledCloseIcon />
              </ModalCloseButton>
            </ModalTop>

            <ShareOptionGrid>
              <ShareOptionButton
                type="button"
                onClick={handleInstagramStoryShare}
                disabled={isSharePending}
                $variant="instagram"
              >
                <ShareOptionIconWrapper $variant="instagram">
                  <StyledShareIcon2 />
                </ShareOptionIconWrapper>
                <ShareOptionTitle>다른 앱으로 공유</ShareOptionTitle>
              </ShareOptionButton>

              <ShareOptionButton
                type="button"
                onClick={handleImageDownload}
                disabled={isSharePending}
                $variant="download"
              >
                <ShareOptionIconWrapper $variant="download">
                  <StyledDownloadIcon />
                </ShareOptionIconWrapper>
                <ShareOptionTitle>이미지 다운로드</ShareOptionTitle>
              </ShareOptionButton>

              <ShareOptionButton
                type="button"
                onClick={handleImageCopy}
                disabled={isSharePending}
                $variant="download"
              >
                <ShareOptionIconWrapper $variant="download">
                  <StyledCopyIcon />
                </ShareOptionIconWrapper>
                <ShareOptionTitle>이미지 복사</ShareOptionTitle>
              </ShareOptionButton>
            </ShareOptionGrid>

            <ShareStatus $tone={shareMessageTone}>{shareMessage || '공유 방식을 선택해 주세요.'}</ShareStatus>
          </ShareModal>
        </ModalBackdrop>
      )}
    </PageWrapper>
  );
}

function TemplateContent({ templateId, data, backgroundImage, compact = false }: TemplateContentProps) {
  const statItems = [
    { label: 'DATE', value: data.playedAt },
    { label: 'TIME', value: data.remainingTime },
    { label: 'HINT', value: data.usedHint },
  ];

  if (templateId === 'center-badge') {
    return (
      <CenterBadge $compact={compact}>
        <CenterBadgeBlurImage src={backgroundImage} alt="" draggable="false" />
        <CenterBadgeShade />
        <CenterBadgeContent>
          <SmallLabel>ROOM IN US</SmallLabel>
          <ThemeName>{data.themeName}</ThemeName>
          <ReviewChip>{data.review}</ReviewChip>
          <MetaLine>
            {data.playedAt} · {data.remainingTime}
          </MetaLine>
        </CenterBadgeContent>
      </CenterBadge>
    );
  }

  if (templateId === 'bottom-record') {
    return (
      <BottomRecord $compact={compact}>
        <RecordTitle>{data.themeName}</RecordTitle>
        <RecordStats>
          {statItems.map((item) => (
            <StatBlock key={item.label}>
              <StatLabel>{item.label}</StatLabel>
              <StatValue>{item.value}</StatValue>
            </StatBlock>
          ))}
        </RecordStats>
      </BottomRecord>
    );
  }

  if (templateId === 'poster') {
    return (
      <PosterBlock $compact={compact}>
        <PosterDate>{data.playedAt}</PosterDate>
        <PosterTitle>{data.themeName}</PosterTitle>
        <PosterReview>{data.review}</PosterReview>
        <PosterFooter>
          {data.result} · {data.satisfaction}
        </PosterFooter>
      </PosterBlock>
    );
  }

  if (templateId === 'corner-stamp') {
    return (
      <CornerStamp $compact={compact}>
        <PostcardTop>
          <PostcardLabel>POST CARD</PostcardLabel>
          <PostageStamp>{data.satisfaction}</PostageStamp>
        </PostcardTop>
        <PostcardBody>
          <StampTitle>{data.themeName}</StampTitle>
          <PostcardDivider />
          <StampText>{data.review}</StampText>
          <StampMeta>
            {data.playedAt} · {data.remainingTime}
          </StampMeta>
        </PostcardBody>
      </CornerStamp>
    );
  }

  if (templateId === 'date-card') {
    return (
      <DateCard $compact={compact}>
        <DateText>{data.playedAt}</DateText>
        <DateTheme>{data.themeName}</DateTheme>
        <DateResult>{data.result}</DateResult>
      </DateCard>
    );
  }

  if (templateId === 'minimal') {
    return (
      <MinimalLine $compact={compact}>
        <MinimalTitle>{data.themeName}</MinimalTitle>
        <MinimalMeta>
          {data.review} / {data.remainingTime}
        </MinimalMeta>
      </MinimalLine>
    );
  }

  if (templateId === 'score-grid') {
    return (
      <ScoreGrid $compact={compact}>
        <ScoreGridBlurImage src={backgroundImage} alt="" draggable="false" />
        <ScoreGridShade />
        <ScoreGridContent>
          <ScoreTitle>{data.themeName}</ScoreTitle>
          <ScoreRows>
            <ScoreItem>
              <span>평점</span>
              <strong>{data.satisfaction}</strong>
            </ScoreItem>
            <ScoreItem>
              <span>인원</span>
              <strong>{data.participantCount}</strong>
            </ScoreItem>
            <ScoreItem>
              <span>추천</span>
              <strong>{data.recommendedHeadcount}</strong>
            </ScoreItem>
            <ScoreItem>
              <span>힌트</span>
              <strong>{data.usedHint}</strong>
            </ScoreItem>
          </ScoreRows>
        </ScoreGridContent>
      </ScoreGrid>
    );
  }

  return (
    <FilmLog $compact={compact}>
      <FilmTop>{data.storeName}</FilmTop>
      <FilmCenter>{data.themeName}</FilmCenter>
      <FilmBottom>
        {data.playedAt} · {data.review} · {data.remainingTime}
      </FilmBottom>
    </FilmLog>
  );
}

function formatRemainingTime(timeString: ReviewShareData['remainingTime']): string {
  if (!timeString) return '-';
  const [, minutes = '00', seconds = '00'] = timeString.split(':');
  return `${minutes}'${seconds}"`;
}

function createShareFileName(themeName: ReviewShareData['themeName'], templateName: TemplateId): string {
  const safeThemeName = (themeName || 'review-share')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase();

  return `${safeThemeName || 'review-share'}-${templateName}.png`;
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default ReviewSharePage;

const PageWrapper = styled.main`
  width: min(70rem, calc(100vw - 2rem));
  margin: 7.5rem auto 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;

  @media (max-width: 768px) {
    width: min(22.5rem, calc(100vw - 1.5rem));
    margin-top: 5rem;
  }
`;

const Toolbar = styled.section`
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;

  @media (max-width: 768px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const TitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const Title = styled.h1`
  margin: 0;
  color: #35384a;
  font-family: Pretendard-Bold;
  font-size: 1.75rem;
`;

const SubTitle = styled.p`
  margin: 0;
  color: #696c7e;
  font-family: Pretendard-Regular;
  font-size: 0.95rem;
`;

const ActionGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;

  @media (max-width: 768px) {
    width: 100%;
    flex-direction: column;
    align-items: stretch;
  }
`;

const SegmentedControl = styled.div`
  display: flex;
  padding: 0.25rem;
  border: 1px solid #c4c6d1;
  border-radius: 0.5rem;
  background: #f9f9fb;
`;

const segmentStyle = css<ActiveProps>`
  position: relative;
  border: 0;
  border-radius: 0.375rem;
  padding: 0.625rem 0.875rem;
  color: ${({ $active }) => ($active ? '#f9f9fb' : '#515467')};
  background: ${({ $active }) => ($active ? '#718ff2' : 'transparent')};
  font-family: Pretendard-Bold;
  font-size: 0.8125rem;
  line-height: 1;
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease;
`;

const SegmentButton = styled.button<ActiveProps>`
  ${segmentStyle}
`;

const UploadButton = styled.label<ActiveProps>`
  ${segmentStyle}
  overflow: hidden;
`;

const ShareButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 8.75rem;
  border: 1px solid var(--RIU_Primary-20, #c7d0ff);
  border-radius: 999rem;
  padding: 0.75rem 1rem;
  background: var(--RIU_Primary-0, #e8eaff);
  color: var(--RIU_Primary-100, #718ff2);
  font-family: Pretendard-Bold;
  font-size: 0.875rem;
  cursor: pointer;
  box-sizing: border-box;

  @media (max-width: 768px) {
    width: 100%;
  }
`;

const StyledShareIcon = styled(ShareIcon)`
  width: 1rem;
  height: 1rem;

  path {
    fill: #718ff2;
  }
`;

const FileInput = styled.input`
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
`;

const Workspace = styled.section`
  display: grid;
  grid-template-columns: minmax(20rem, 29rem) 1fr;
  gap: 1.5rem;
  align-items: start;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const PreviewPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
`;

const PreviewHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const PanelLabel = styled.div`
  color: #515467;
  font-family: Pretendard-Bold;
  font-size: 1rem;
`;

const TemplateName = styled.div`
  color: #818496;
  font-family: Pretendard-Medium;
  font-size: 0.875rem;
`;

const PreviewFrame = styled.div`
  position: relative;
`;

// 투명한 PNG를 미리보기 위에 겹쳐 두어 브라우저 우클릭 메뉴에 이미지 복사·저장이 나오게 한다.
const ContextImage = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  user-select: none;
  z-index: 2;
`;

const RecordCanvas = styled.div`
  aspect-ratio: 1 / 1;
  width: 100%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 0.5rem;
  background: #171a24;
  box-shadow: 0 1rem 2.5rem rgba(53, 56, 74, 0.18);
`;

const CanvasBackgroundImage = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  user-select: none;
  z-index: 0;
`;

// 모든 템플릿 하단 중앙의 빈 여백(템플릿 패딩 1.5em 이상)에 작게 표시하고 PNG 보내기에도 그대로 포함한다.
const Watermark = styled(WatermarkLogo)`
  position: absolute;
  left: 50%;
  bottom: 0.35em;
  z-index: 3;
  width: 2.25em; /* 원본 비율 220:78 */
  height: 0.8em;
  opacity: 0.85;
  transform: translateX(-50%);
  filter: drop-shadow(0 0 0.25em rgba(0, 0, 0, 0.45));
  pointer-events: none;
`;

const CanvasShade = styled.div<{ $gradient?: string }>`
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: ${({ $gradient = 'linear-gradient(180deg, rgba(0,0,0,0.1), rgba(0,0,0,0.45))' }) => $gradient};
  z-index: 1;
`;

const TemplatePanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
`;

const TemplateGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.875rem;

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`;

const TemplateButton = styled.button<ActiveProps>`
  display: grid;
  grid-template-columns: ${TEMPLATE_THUMB_SIZE}px 1fr;
  gap: 0.75rem;
  align-items: center;
  border: 1px solid ${({ $active }) => ($active ? '#718ff2' : '#d6d6df')};
  border-radius: 0.5rem;
  padding: 0.625rem;
  background: ${({ $active }) => ($active ? '#f3f5ff' : '#f9f9fb')};
  text-align: left;
  cursor: pointer;
  box-shadow: ${({ $active }) => ($active ? '0 0 0 2px rgba(113,143,242,0.16)' : 'none')};
`;

const ModalBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 3500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.6);
`;

const ShareModal = styled.div`
  width: 25rem;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1.5rem;
  border-radius: 0.625rem;
  background: var(--RIU_Monochrome-10, #f9f9fb);
  box-sizing: border-box;

  @media (max-width: 768px) {
    width: 22rem;
    padding: 1.25rem;
  }
`;

const ModalTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
`;

const ModalCloseButton = styled.button`
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--RIU_Monochrome-30, #e7e8ed);
  border-radius: 999rem;
  background: var(--RIU_Monochrome-10, #f9f9fb);
  cursor: pointer;
  opacity: ${({ disabled }) => (disabled ? 0.45 : 1)};
  flex-shrink: 0;
`;

const StyledCloseIcon = styled(CloseIcon)`
  width: 1rem;
  height: 1rem;

  path {
    fill: #818496;
  }
`;

const ModalHeader = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const ModalTitle = styled.h2`
  margin: 0;
  color: var(--RIU_Primary-100, #718ff2);
  font-family: Pretendard-Bold;
  font-size: 1.25rem;
`;

const ModalDescription = styled.p`
  margin: 0;
  color: var(--RIU_Monochrome-100, #818496);
  font-family: Pretendard-Medium;
  font-size: 0.875rem;
  line-height: 1.5;
  word-break: keep-all;

  @media (max-width: 768px) {
    br {
      display: none;
    }
  }
`;

const ShareOptionGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
`;

const ShareOptionButton = styled.button<{ $variant: ShareVariant }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
  padding: 0.875rem 0.375rem;
  border: 1px solid ${({ $variant }) => ($variant === 'instagram' ? '#F1D7E4' : '#D9E0FF')};
  border-radius: 0.625rem;
  background: ${({ $variant }) => ($variant === 'instagram' ? '#FFF8FB' : '#F5F7FF')};
  text-align: center;
  cursor: pointer;
  opacity: ${({ disabled }) => (disabled ? 0.55 : 1)};
  box-sizing: border-box;
`;

const ShareOptionIconWrapper = styled.div<{ $variant: ShareVariant }>`
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 999rem;
  background: ${({ $variant }) =>
    $variant === 'instagram' ? 'rgba(255, 188, 214, 0.4)' : 'rgba(113, 143, 242, 0.16)'};
`;

const StyledShareIcon2 = styled(ShareIcon)`
  width: 1.125rem;
  height: 1.125rem;

  path {
    fill: #717486;
  }
`;

const StyledDownloadIcon = styled(DownloadIcon)`
  width: 1.125rem;
  height: 1.125rem;

  path {
    fill: #717486;
  }
`;

const StyledCopyIcon = styled(CopyIcon)`
  width: 1.125rem;
  height: 1.125rem;

  path {
    fill: #717486;
  }
`;

const ShareOptionTitle = styled.div`
  color: var(--RIU_Monochrome-500, #515467);
  font-family: Pretendard-Bold;
  font-size: 0.8125rem;
  line-height: 1.35;
  word-break: keep-all;
`;

const ShareStatus = styled.div<{ $tone: ShareMessageTone }>`
  padding: 0.875rem 1rem;
  border-radius: 0.625rem;
  border: 1px solid
    ${({ $tone }) =>
      $tone === 'success'
        ? 'rgba(113, 200, 156, 0.32)'
        : $tone === 'error'
          ? 'rgba(255, 132, 132, 0.28)'
          : 'var(--RIU_Monochrome-30, #E7E8ED)'};
  background: ${({ $tone }) =>
    $tone === 'success'
      ? 'rgba(120, 217, 168, 0.10)'
      : $tone === 'error'
        ? 'rgba(255, 132, 132, 0.08)'
        : 'var(--RIU_Monochrome-20, #F0F0F4)'};
  color: ${({ $tone }) =>
    $tone === 'success' ? '#398A63' : $tone === 'error' ? '#D05E5E' : 'var(--RIU_Monochrome-200, #717486)'};
  font-family: Pretendard-Medium;
  font-size: 0.875rem;
  line-height: 1.45;
`;

const TemplateThumb = styled.div`
  aspect-ratio: 1 / 1;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 0.375rem;
  background: #171a24;
`;

const TemplateThumbScene = styled.div<{ $sceneSize: number; $scale: number }>`
  width: ${({ $sceneSize }) => `${$sceneSize}px`};
  height: ${({ $sceneSize }) => `${$sceneSize}px`};
  position: absolute;
  top: 0;
  left: 0;
  isolation: isolate;
  overflow: hidden;
  border-radius: 0.5rem;
  background: #171a24;
  transform-origin: top left;
  transform: ${({ $scale }) => `scale(${$scale})`};
`;

const TemplateMeta = styled.div`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
`;

const TemplateTitle = styled.div`
  color: #35384a;
  font-family: Pretendard-Bold;
  font-size: 0.875rem;
`;

const TemplateDescription = styled.div`
  color: #818496;
  font-family: Pretendard-Regular;
  font-size: 0.75rem;
  line-height: 1.35;
`;

const Overlay = styled.div<{ $template: TemplateId }>`
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  color: #f9f9fb;
  text-shadow: 0 0.125rem 0.875rem rgba(0, 0, 0, 0.45);
  ${({ $template }) => getTemplatePlacement($template)}
`;

function getTemplatePlacement(template: TemplateId) {
  const placements = {
    'center-badge': css`
      align-items: center;
      justify-content: center;
    `,
    'bottom-record': css`
      align-items: flex-end;
      justify-content: stretch;
    `,
    poster: css`
      align-items: stretch;
      justify-content: stretch;
    `,
    'corner-stamp': css`
      align-items: flex-end;
      justify-content: flex-end;
    `,
    'date-card': css`
      align-items: flex-start;
      justify-content: flex-start;
    `,
    minimal: css`
      align-items: flex-end;
      justify-content: flex-start;
    `,
    'score-grid': css`
      align-items: center;
      justify-content: center;
    `,
    film: css`
      align-items: stretch;
      justify-content: stretch;
    `,
  };

  return placements[template] ?? placements['center-badge'];
}

const compactScale = css<CompactProps>`
  ${({ $compact }) =>
    $compact &&
    css`
      transform: scale(0.92);
    `}
`;

const CenterBadge = styled.div<CompactProps>`
  width: 68%;
  min-height: 42%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  border: 1px solid rgba(249, 249, 251, 0.5);
  border-radius: 999rem;
  background: rgba(10, 12, 18, 0.24);
  ${compactScale}
`;

const CenterBadgeBlurImage = styled.img`
  position: absolute;
  inset: -14%;
  width: 128%;
  height: 128%;
  object-fit: cover;
  filter: blur(28px) brightness(0.52);
  transform: scale(1.08);
  z-index: 0;
  pointer-events: none;
  user-select: none;
`;

const CenterBadgeShade = styled.div`
  position: absolute;
  inset: 0;
  z-index: 1;
  background: radial-gradient(circle at 50% 28%, rgba(255, 255, 255, 0.12), transparent 34%), rgba(10, 12, 18, 0.52);
  pointer-events: none;
`;

const CenterBadgeContent = styled.div`
  position: relative;
  z-index: 2;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  padding: 2.1rem 1.75rem;
  box-sizing: border-box;
`;

const SmallLabel = styled.div`
  font-family: Pretendard-Bold;
  font-size: 0.7rem;
  letter-spacing: 0;
  opacity: 0.82;
`;

const ThemeName = styled.div`
  max-width: 86%;
  overflow-wrap: anywhere;
  text-align: center;
  font-family: Pretendard-Black;
  font-size: 2rem;
  line-height: 1.1;
`;

const ReviewChip = styled.div`
  padding: 0.45rem 0.75rem;
  border-radius: 999rem;
  background: #f9f9fb;
  color: #35384a;
  font-family: Pretendard-Bold;
  font-size: 0.8rem;
  text-shadow: none;
`;

const MetaLine = styled.div`
  font-family: Pretendard-Bold;
  font-size: 0.85rem;
`;

const BottomRecord = styled.div<CompactProps>`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 2rem;
  background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.78));
  ${compactScale}
`;

const RecordTitle = styled.div`
  font-family: Pretendard-Black;
  font-size: 2rem;
  line-height: 1.05;
`;

const RecordStats = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
`;

const StatBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
`;

const StatLabel = styled.div`
  color: rgba(249, 249, 251, 0.68);
  font-family: Pretendard-Bold;
  font-size: 0.7rem;
`;

const StatValue = styled.div`
  font-family: Pretendard-Black;
  font-size: 1rem;
`;

const PosterBlock = styled.div<CompactProps>`
  width: 100%;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: linear-gradient(90deg, rgba(6, 9, 20, 0.72), transparent 72%);
  ${compactScale}
`;

const PosterDate = styled.div`
  font-family: Pretendard-Bold;
  font-size: 1rem;
`;

const PosterTitle = styled.div`
  max-width: 72%;
  overflow-wrap: anywhere;
  font-family: Pretendard-Black;
  font-size: 3rem;
  line-height: 1;
`;

const PosterReview = styled.div`
  width: fit-content;
  padding: 0.5rem 0.75rem;
  border: 1px solid rgba(249, 249, 251, 0.6);
  border-radius: 0.375rem;
  font-family: Pretendard-Bold;
`;

const PosterFooter = styled.div`
  font-family: Pretendard-Bold;
`;

const CornerStamp = styled.div<CompactProps>`
  margin: 1.5rem;
  width: 13.75rem;
  min-height: 9rem;
  padding: 0.85rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.75rem;
  border: 1px solid rgba(53, 56, 74, 0.22);
  border-radius: 0.5rem;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.92), rgba(239, 241, 247, 0.84)),
    repeating-linear-gradient(0deg, transparent 0 0.7rem, rgba(113, 143, 242, 0.09) 0.7rem 0.75rem);
  color: #35384a;
  text-shadow: none;
  box-shadow: 0 0.75rem 1.5rem rgba(0, 0, 0, 0.18);
  transform: rotate(-2deg);
  ${compactScale}
`;

const PostcardTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
`;

const PostcardLabel = styled.div`
  color: #718ff2;
  font-family: Pretendard-Black;
  font-size: 0.72rem;
`;

const PostageStamp = styled.div`
  width: 2.45rem;
  height: 2.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px dashed rgba(53, 56, 74, 0.45);
  border-radius: 0.18rem;
  color: #515467;
  font-family: Pretendard-Black;
  font-size: 0.78rem;
  background: rgba(249, 249, 251, 0.72);
`;

const PostcardBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
`;

const PostcardDivider = styled.div`
  width: 100%;
  height: 1px;
  background: repeating-linear-gradient(90deg, rgba(53, 56, 74, 0.28) 0 0.5rem, transparent 0.5rem 0.75rem);
`;

const StampTitle = styled.div`
  font-family: Pretendard-Black;
  font-size: 1.25rem;
  line-height: 1.08;
  overflow-wrap: anywhere;
`;

const StampText = styled.div`
  color: #515467;
  font-family: Pretendard-Bold;
  font-size: 0.82rem;
`;

const StampMeta = styled.div`
  color: #818496;
  font-family: Pretendard-Bold;
  font-size: 0.72rem;
`;

const DateCard = styled.div<CompactProps>`
  margin: 1.5rem;
  width: 13rem;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  border-radius: 0.5rem;
  background: rgba(249, 249, 251, 0.9);
  color: #35384a;
  text-shadow: none;
  ${compactScale}
`;

const DateText = styled.div`
  color: #718ff2;
  font-family: Pretendard-Black;
  font-size: 1.3rem;
`;

const DateTheme = styled.div`
  font-family: Pretendard-Black;
  font-size: 1.65rem;
  line-height: 1.08;
`;

const DateResult = styled.div`
  color: #515467;
  font-family: Pretendard-Bold;
`;

const MinimalLine = styled.div<CompactProps>`
  margin: 1.5rem;
  padding: 0.75rem 0;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  border-top: 1px solid rgba(249, 249, 251, 0.72);
  border-bottom: 1px solid rgba(249, 249, 251, 0.72);
  ${compactScale}
`;

const MinimalTitle = styled.div`
  font-family: Pretendard-Black;
  font-size: 1.25rem;
`;

const MinimalMeta = styled.div`
  font-family: Pretendard-Bold;
  font-size: 0.875rem;
  color: rgba(249, 249, 251, 0.82);
`;

const ScoreGrid = styled.div<CompactProps>`
  width: 70%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border-radius: 0.5rem;
  background: rgba(10, 12, 18, 0.34);
  ${compactScale}
`;

const ScoreGridBlurImage = styled.img`
  position: absolute;
  inset: -14%;
  width: 128%;
  height: 128%;
  object-fit: cover;
  filter: blur(28px) brightness(0.48);
  transform: scale(1.08);
  z-index: 0;
  pointer-events: none;
  user-select: none;
`;

const ScoreGridShade = styled.div`
  position: absolute;
  inset: 0;
  z-index: 1;
  background: radial-gradient(circle at 50% 24%, rgba(255, 255, 255, 0.1), transparent 36%), rgba(10, 12, 18, 0.58);
  pointer-events: none;
`;

const ScoreGridContent = styled.div`
  position: relative;
  z-index: 2;
  width: 100%;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  box-sizing: border-box;
`;

const ScoreTitle = styled.div`
  font-family: Pretendard-Black;
  font-size: 1.55rem;
  text-align: center;
`;

const ScoreRows = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
`;

const ScoreItem = styled.div`
  min-height: 4rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 0.2rem;
  border: 1px solid rgba(249, 249, 251, 0.24);
  border-radius: 0.375rem;

  span {
    color: rgba(249, 249, 251, 0.68);
    font-family: Pretendard-Bold;
    font-size: 0.75rem;
  }

  strong {
    max-width: 100%;
    overflow-wrap: anywhere;
    text-align: center;
    font-family: Pretendard-Black;
    font-size: 1rem;
  }
`;

const FilmLog = styled.div<CompactProps>`
  width: 100%;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.8) 0 16%, transparent 16% 84%, rgba(0, 0, 0, 0.8) 84% 100%);
  ${compactScale}
`;

const FilmTop = styled.div`
  font-family: Pretendard-Bold;
  font-size: 0.95rem;
`;

const FilmCenter = styled.div`
  align-self: center;
  max-width: 78%;
  overflow-wrap: anywhere;
  text-align: center;
  font-family: Pretendard-Black;
  font-size: 2.6rem;
  line-height: 1.05;
`;

const FilmBottom = styled.div`
  align-self: flex-end;
  font-family: Pretendard-Bold;
  font-size: 0.9rem;
`;
