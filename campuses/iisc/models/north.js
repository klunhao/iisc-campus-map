import { north, northBounds } from './district.js';
import { neighbourhood } from './neighbourhood.js';
export const { stops, build, trees } = neighbourhood(north, northBounds);
