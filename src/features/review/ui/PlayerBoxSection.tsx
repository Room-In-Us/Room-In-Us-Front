import styled from "styled-components";
import ReviewDropdown from "./ReviewDropdown";
import Trash from "../../../shared/assets/icons/reviewWrite/trashicon.svg";
import { skillOptions } from '../modal/reviewDataList';
import type { ReviewDraftParticipant } from '../../themeDetail/model/reviewAtom';
import type { ThemeProficiency } from '../../../shared/types/theme';
import { pressable } from '../../../shared/utils/pressable';

type PlayerBoxSectionProps = {
  skill: ReviewDraftParticipant['proficiency'];
  note: ReviewDraftParticipant['remark'];
  isOwner: boolean;
  onSkillChange: (value: ThemeProficiency | null) => void;
  onNoteChange: (value: string) => void;
  onRemove: () => void;
};

export default function PlayerBoxSection({
  skill,
  note,
  isOwner,
  onSkillChange,
  onNoteChange,
  onRemove,
}: PlayerBoxSectionProps) {
  return (
    <BoxSection>
      <ReviewDropdown
        placeholder="숙련도 선택"
        options={skillOptions}
        selected={skill}
        onSelect={onSkillChange}
        variant="skill"
      />
      <Box2>
        <Box2Input
          placeholder="특이 사항 입력 (선택)"
          value={note ?? ''}
          maxLength={200} // 서버 저장 칸이 200자 (#537)
          onChange={(e) => onNoteChange(e.target.value.slice(0, 200))}
        />
      </Box2>
      {isOwner ? (
        <SubText>(본인)</SubText>
      ) : (
        <TrashIcon {...pressable} aria-label="인원 삭제" src={Trash} onClick={onRemove} />
      )}
    </BoxSection>
  );
}


const BoxSection = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.625em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 100%;
  }
`;

const Box2 = styled.div`
  display: flex;
  width: 13.5em;
  height: 2.25em;
  padding: 0.625em 0.875em;
  align-items: center;
  justify-content: center;
  border-radius: 0.3125em;
  border: 1px solid var(--RIU_Monochrome-60, #C4C6D1);
  box-sizing: border-box;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    flex: 1;
    height: 1.875em;
  }
`;

const Box2Input = styled.input`
  width: 100%;
  color: var(--RIU_Monochrome-500, #515467);
  font-family: Pretendard-Medium;
  font-size: 0.75rem; /* 감싼 칸이 0.8em이라 rem으로 고정. 14px은 주변 글씨보다 커서 12px (#632, #634) */
  outline: none;
  background: none;
  border: none;
  box-shadow: none;

  &::placeholder {
    color: var(--RIU_Monochrome-80, #A1A4B5);
    font-family: Pretendard-Medium;
  }

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 16px; /* 16px보다 작으면 아이폰 사파리가 입력칸을 누를 때 화면을 확대한다 (#503) */
    &::placeholder {
      font-size: 0.75rem; /* 8px은 읽기 힘들어 12px (#632) */
    }
  }
`;

const SubText = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--RIU_Monochrome-100, #818496);
  font-family: Pretendard-Bold;
  font-size: 0.75em;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    font-size: 0.625em;
  }
`;

const TrashIcon = styled.img`
  width: 1.875em;
  height: 1.875em;
  box-sizing: border-box;
  cursor: pointer;

  @media (max-width: 1024px) {
  }
  @media (max-width: 768px) {
    width: 1.625em;
    height: 1.625em;
  }
`;
