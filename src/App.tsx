import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AnimatedBackground } from './components/AnimatedBackground';
import { AppShell } from './components/AppShell';
import Board from './pages/Board';
import Campus from './pages/Campus';
import Inbox from './pages/Inbox';
import ItemDetail from './pages/ItemDetail';
import MyStuff from './pages/MyStuff';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AnimatedBackground />
      <div className="relative z-[1]">
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Board />} />
            <Route path="my-stuff" element={<MyStuff />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="campus" element={<Campus />} />
            <Route path="item/:id" element={<ItemDetail />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </div>
    </BrowserRouter>
  );
}
