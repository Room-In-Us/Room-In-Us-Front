import { forwardRef, useImperativeHandle } from "react";
import styled from "styled-components";
import { 
  Wrapper, 
  FilterContainer, 
  FilterTextWrapper, 
  FilterText, 
  FilterIcon, 
  DropDownIcon, 
  DropdownMenu, 
  DropdownHeader, 
  DropdownItem,
  MenuWrapper } from "../../styles/FilterStyles";
import DropDownImg from "../../assets/icons/common/arrow/downArrow.svg";
import UnselectedIcon from '../../assets/icons/common/filterIcon/unselected.svg';
import SelectedIcon from '../../assets/icons/common/filterIcon/selected.svg';
import Icon1 from '../../assets/icons/genre/camera.svg';
import useDevice from "../../hooks/useDevice";
import useDropdown from "../../hooks/useDropDown";
import { getPriceBasisLabel, peopleOptions } from "./OptionList";
import type { FilterSelectionHandle } from './filterTypes';
import { pressable } from '../../utils/pressable';

type PeopleFilterProps = {
  selected?: number | null;
  onSelect?: (value: number) => void;
  isMobile?: boolean;
};

const PeopleFilter = forwardRef<FilterSelectionHandle<number>, PeopleFilterProps>(({ onSelect, selected: externalSelected }, ref) => {
  
  const { isMobile } = useDevice();
  
  const {
    isOpen,
    handleSelect,
    selected,
    toggleDropdown,
    position,
    triggerRef: filterRef,
    dropdownRef,
    reset
  } = useDropdown({ 
    defaultValue: externalSelected,
    initialWidth: 190,
    responsive: true,
    onSelect,
   });

   useImperativeHandle(ref, () => ({
    reset,
    getValue: () => selected,
  }));

  return (
    <Wrapper>
      { !isMobile && (
      <FilterContainer {...pressable} ref={filterRef} onClick={toggleDropdown}>
        <FilterTextWrapper>
          <FilterIcon src={Icon1} />
          <FilterText>{getPriceBasisLabel(selected)}</FilterText>
        </FilterTextWrapper>
        <DropDownIcon src={DropDownImg} $isRotated={isOpen}/>
      </FilterContainer>
      )}

   
   {isMobile ? (
      <MenuWrapper>
            {peopleOptions.map((option) => (
              <DropdownItem key={option.value} {...pressable} onClick={() => handleSelect(option.value)} $isSelected={selected === option.value}>
                <RadioIcon src={selected === option.value ? SelectedIcon : UnselectedIcon} alt="radio-icon" />
                <RadioLabel $isSelected={selected === option.value}>{option.label}</RadioLabel>
              </DropdownItem>
            ))}
      </MenuWrapper>
    ) : (
      <DropdownMenu ref={dropdownRef} style={{top: position.top, left: position.left}} $isVisible={isOpen}>
        <DropdownHeader>가격 기준</DropdownHeader>
        {peopleOptions.map((option) => (
          <DropdownItem key={option.value} {...pressable} onClick={() => handleSelect(option.value)} $isSelected={selected === option.value}>
            <RadioIcon src={selected === option.value ? SelectedIcon : UnselectedIcon} alt="radio-icon" />
            <RadioLabel $isSelected={selected === option.value}>{option.label}</RadioLabel>
          </DropdownItem>
        ))}
      </DropdownMenu>
    )}
    </Wrapper>
  );
});

// eslint 에러 방지용 displayName 정의
PeopleFilter.displayName = "PeopleFilter";

// CSS
export const RadioIcon = styled.img`
  display: flex;
  width: 0.9375rem;
  height: 0.9375rem;
  justify-content: center;
  align-items: center;

  @media (max-width: 1024px) {
    width: 0.703125rem;
    height: 0.703125rem;
  }
  @media (max-width: 768px) {
    width: 0.9375rem;
    height: 0.9375rem;
  }
`;

export const RadioLabel = styled.div<{ $isSelected: boolean }>`
  font-size: 0.875rem;
  font-family: ${({ $isSelected }) => ($isSelected ? "Pretendard-Bold" : "Pretendard-Medium")};
  color: ${({ $isSelected }) => ($isSelected ? "var(--RIU_Primary-300, #5B6ACC)" : "var(--RIU_Monochrome-200, #717486)")};

  @media (max-width: 1024px) {
    font-size: 0.65625rem;
  }
  @media (max-width: 768px) {
    font-size: 0.75rem;
  }
`;

export default PeopleFilter;
