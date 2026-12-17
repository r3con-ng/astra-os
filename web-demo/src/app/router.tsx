import { createBrowserRouter, Link, useRouteError } from 'react-router-dom';
import { SiteLayout } from '../site/SiteLayout';
import Landing from '../pages/Landing';
import About from '../pages/About';
import Roadmap from '../pages/Roadmap';
import Contribute from '../pages/Contribute';
import Privacy from '../pages/Privacy';
import NotFound from '../pages/NotFound';
import Demo from '../pages/Demo';

function RouterError() {
  const error = useRouteError();
  const message = error instanceof Error ? error.message : 'The page could not be loaded.';
  return (
    <div className="page page-404">
      <div className="page-404-card">
        <span className="eyebrow">Something went wrong</span>
        <h1>A page failed to load.</h1>
        <p>{message}</p>
        <div className="page-404-actions">
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <SiteLayout />,
    errorElement: <RouterError />,
    children: [
      { index: true, element: <Landing /> },
      { path: 'about', element: <About /> },
      { path: 'roadmap', element: <Roadmap /> },
      { path: 'contribute', element: <Contribute /> },
      { path: 'privacy', element: <Privacy /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/demo',
    element: <Demo />,
    errorElement: <RouterError />,
  },
]);
