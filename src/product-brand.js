export function productBrand() {
  const name=(process.env.PRODUCT_NAME||'Routiva').trim().slice(0,48)||'Routiva';
  const label=(process.env.PRODUCT_LABEL||'Delivery recovery').trim().slice(0,48);
  return {name,label};
}
export function htmlText(value) {
  return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
