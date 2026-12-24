export function options(price: number, rx: boolean, progressive: boolean) {
  return (rx ? [1200, 2200, ...(progressive ? [3500] : [])] : [0]).map(
    (lens, index) => ({ index, frame: price, lens, total: price + lens }),
  );
}
