
  import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
  import { AuthProvider } from './AuthContext'
  import Register from './pages/Register'
  import Login from './pages/Login'
  import Home from './pages/Home'
  import SetPassword from './pages/SetPassword'
  import ResetPassword from './pages/ResetPassword'
  import ForgotPassword from './pages/ForgotPassword'
  import UserManagement from './pages/UserManagement'
  import CustomerList from './pages/CustomerList'
  import ProductList from './pages/ProductList'
  import JobManagement from './pages/JobManagement'
  import DepartmentManagement from './pages/DepartmentManagement'
  import EmployeeManagement from './pages/EmployeeManagement'
  import EmployeeProfile from './pages/EmployeeProfile'
  import JobHistoryManagement from './pages/JobHistoryManagement'
  import SalesList from './pages/SalesList'
  import BalanceView from './pages/BalanceView'
  import Reports from './pages/Reports'
  import AuditLogViewer from './pages/AuditLogViewer'

  function App() {
    return (
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/register" replace />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/home" element={<Home />} />
            <Route path="/users" element={<UserManagement />} />
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/products" element={<ProductList />} />
            <Route path="/jobs" element={<JobManagement />} />
            <Route path="/departments" element={<DepartmentManagement />} />
            <Route path="/employees" element={<EmployeeManagement />} />
            <Route path="/employees/:empno" element={<EmployeeProfile />} />
            <Route path="/job-history" element={<JobHistoryManagement />} />
            <Route path="/sales" element={<SalesList />} />
            <Route path="/balances" element={<BalanceView />} />
            <Route path="/audit-logs" element={<AuditLogViewer />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/reports/:reportId" element={<Reports />} />
            <Route path="/set-password" element={<SetPassword />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    )
  }

  export default App
