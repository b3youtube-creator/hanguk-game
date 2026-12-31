// 화면 전환: 지금 화면과 다음 화면이 겹치며 바뀜 (디졸브). 브라우저에 있는 기능이라 그림을 더 받지 않고, 없는 휴대폰에서는 그냥 바로 바뀜
// 길이는 css/style.css의 ::view-transition
const calm = matchMedia('(prefers-reduced-motion:reduce)');
export function dissolve(change) {
  if (!document.startViewTransition || calm.matches) return void change();
  document.startViewTransition(change).ready.catch(() => {}); // 빨리 연달아 누르면 앞의 효과만 건너뜀 (화면은 바뀜)
}
