import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { Landing } from '../src/Landing.jsx';

export const markup = renderToString(<StaticRouter location="/"><Landing /></StaticRouter>);
