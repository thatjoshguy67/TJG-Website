import { resolveBooleanFlag } from './resolveBooleanFlag';
import { oneUiSansFlexEnabled, oneUiSansFlexEffectsEnabled } from '../flags';

export const getOneUiSansFlexEnabled = () => resolveBooleanFlag(oneUiSansFlexEnabled);
export const getOneUiSansFlexEffectsEnabled = () => resolveBooleanFlag(oneUiSansFlexEffectsEnabled);
