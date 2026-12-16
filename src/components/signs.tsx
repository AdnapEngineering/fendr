import { LikeIcon, PassIcon } from './icons';

/** Like is always the round green sign. Set its size with className. */
export const LikeSign = ({ className }: { className: string }) => (
  <span
    className={`grid place-items-center rounded-full border-[3px] border-white bg-guide text-white ${className}`}
  >
    <LikeIcon className="size-1/2" />
  </span>
);

/** Pass is always the yellow diamond. It is a turned square, so it is wider than its size. */
export const PassSign = ({ className }: { className: string }) => (
  <span
    className={`grid rotate-45 place-items-center rounded-[14%] bg-caution text-asphalt ${className}`}
  >
    <span className="grid size-[88%] place-items-center rounded-[10%] border-[3px] border-current in-[.sign-buttons]:phone:border-2">
      <PassIcon className="size-4/5 -rotate-45" />
    </span>
  </span>
);
