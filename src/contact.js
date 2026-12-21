import { content, template } from './content.js';
export const office = {
  ...content.office,
  phoneLink: template ? '@@phoneLink@@' : 'tel:+' + content.office.phone.replace(/\D/g,''),
};
export const company = content.company;
