import {readFileSync} from 'node:fs';
const config=JSON.parse(readFileSync(new URL('../config/brands.json',import.meta.url),'utf8'));
export function brandConfig(brand) {
  return {...config.default,...(Object.hasOwn(config,brand)?config[brand]:{})};
}
export function brandLanguage(brand,preferred) {
  const {languages}=brandConfig(brand);
  return languages.includes(preferred)?preferred:languages[0]||'en';
}
export function allowedAction(brand,action) {
  return action==='opt_out'||brandConfig(brand).allowedActions.includes(action);
}
export function brandTone(brand,text,lang='en') {
  const {tone}=brandConfig(brand);
  if(tone==='warm'&&lang==='en') return 'Hello! '+text;
  if(tone==='concise') return text.replace(/^The courier reported an address issue\. /,'Address issue. ');
  return text;
}
