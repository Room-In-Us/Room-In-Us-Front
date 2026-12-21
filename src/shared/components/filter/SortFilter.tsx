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
import Satisfaction from '../../assets/icons/genre/satisfaction.svg';
import DropDownImg from '../../assets/icons/common/arrow/downArrow.svg';
import Check from '../../assets/icons/common/filterIcon/check.svg';
import useDevice from "../../hooks/useDevice";
import useDropdown from "../../hooks/useDropDown";
import { sortOptions } from "./OptionList";
import type { ThemeSortOption } from '../../types/theme';
import type { FilterSelectionHandle } from './filterTypes';
import { pressable } from '../../utils/pressable';

type SortFilterProps = {
  selected?: ThemeSortOption | null;
  onSelect?: (value: ThemeSortOption) => void;
  isMobile?: boolean;
};

const SortFilter = forwardRef<FilterSelectionHandle<ThemeSortOption>, SortFilterProps>(({ onSelect, selected: externalSelected }, ref) => {
  const { isMobile } = useDevice();
  const {
    isOpen,
    selected,
    toggleDropdown,
    handleSelect,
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
        <FilterContainer {...pressable} ref={filterRef} onClick={toggleDropdown} >
          <FilterTextWrapper>
            <FilterIcon src={Satisfaction} />
            <FilterText>{sortOptions.find((o) => o.value === selected)?.label}</FilterText>
          </FilterTextWrapper>
          <DropDownIcon src={DropDownImg} $isRotated={isOpen}/>
        </FilterContainer>
      )}
    

   {isMobile ? (
      <MenuWrapper>
            {sortOptions.map(({value, label, icon: Icon}) => (
              <DropdownItem key={value} {...pressable} onClick={() => handleSelect(value)} $isSelected={selected === value}>
                <StyledIcon>
                  <Icon style={{ color: selected === value ? "#5B6ACC" : "#717486" }} />
                </StyledIcon>
                <RadioLabel $isSelected={selected === value}>{label}</RadioLabel>
                {selected === value && <SelectIcon src={Check} />}
              </DropdownItem>
            ))}
      </MenuWrapper>
    ) : (
      <DropdownMenu ref={dropdownRef} style={{top: position.top, left: position.left}} $isVisible={isOpen} >
        <DropdownHeader>정렬 기준</DropdownHeader>
        {sortOptions.map(({value, label, icon: Icon}) => (
          <DropdownItem key={value} {...pressable} onClick={() => handleSelect(value)} $isSelected={selected === value}>
            <StyledIcon>
              <Icon style={{ color: selected === value ? "#5B6ACC" : "#717486" }} />
            </StyledIcon>
            <RadioLabel $isSelected={selected === value}>{label}</RadioLabel>
            {selected === value && <SelectIcon src={Check} />}
          </DropdownItem>
        ))}
      </DropdownMenu>
    )}
    </Wrapper>
  );
})

// eslint 에러 방지용 displayName 정의
SortFilter.displayName = "SortFilter";

// CSS
const StyledIcon = styled.div`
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

const RadioLabel = styled.div<{ $isSelected: boolean }>`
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

const SelectIcon = styled.img`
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

export default SortFilter;
