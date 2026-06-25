import { Routes, Route } from 'react-router-dom';
import Home from './routes/Home';
import Play from './routes/Play';
import Edit from './routes/Edit';
import Import from './routes/Import';
import Projects from './routes/Projects';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/play/:projectId?" element={<Play />} />
      <Route path="/edit/:projectId?" element={<Edit />} />
      <Route path="/import" element={<Import />} />
      <Route path="/projects" element={<Projects />} />
    </Routes>
  );
}
