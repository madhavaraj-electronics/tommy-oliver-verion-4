import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ProjectsProvider } from '@/context/ProjectsContext';
import { WorkspaceProvider } from '@/context/WorkspaceContext';
import { AccountModal } from '@/components/auth/AccountModal';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { TasksPage } from '@/pages/TasksPage';
import { PlannerPage } from '@/pages/PlannerPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { PersonalLifePage } from '@/pages/PersonalLifePage';
import { GoalsHabitsPage } from '@/pages/GoalsHabitsPage';
import { NotesPage } from '@/pages/NotesPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { SettingsPage } from '@/pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProjectsProvider>
          <WorkspaceProvider>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/planner" element={<PlannerPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/personal" element={<PersonalLifePage />} />
                <Route path="/goals" element={<GoalsHabitsPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<DashboardPage />} />
              </Route>
            </Routes>
            <AccountModal />
          </WorkspaceProvider>
        </ProjectsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
