import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';
import * as api from '../api';

// Mock the api module
jest.mock('../api');

describe('LoginPage', () => {
  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
  });

  test('renders login form', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/用户名/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/密码/i)).toBeInTheDocument();
    expect(screen.getByText(/登录/i)).toBeInTheDocument();
  });

  test('shows validation errors for empty fields', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const loginButton = screen.getByText(/登录/i);
    fireEvent.click(loginButton);

    expect(screen.getByText(/用户名不能为空/i)).toBeInTheDocument();
    expect(screen.getByText(/密码不能为空/i)).toBeInTheDocument();
  });

  test('submits login form with valid credentials', async () => {
    // Mock successful login response
    api.login.mockResolvedValue({
      token: 'test-token',
      user: {
        id: 1,
        username: 'admin',
        email: 'admin@example.com',
        role: 'admin'
      }
    });

    // Mock localStorage
    Storage.prototype.setItem = jest.fn();

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    // Fill in form
    const usernameInput = screen.getByLabelText(/用户名/i);
    const passwordInput = screen.getByLabelText(/密码/i);
    const loginButton = screen.getByText(/登录/i);

    fireEvent.change(usernameInput, { target: { value: 'admin' } });
    fireEvent.change(passwordInput, { target: { value: 'admin123' } });
    fireEvent.click(loginButton);

    // Wait for login to complete
    await waitFor(() => {
      expect(api.login).toHaveBeenCalledWith('admin', 'admin123');
    });

    // Check if token is stored
    expect(localStorage.setItem).toHaveBeenCalledWith('token', 'test-token');
    expect(localStorage.setItem).toHaveBeenCalledWith('user', JSON.stringify({
      id: 1,
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin'
    }));
  });

  test('shows error message for invalid credentials', async () => {
    // Mock failed login response
    api.login.mockRejectedValue(new Error('用户名或密码错误'));

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    // Fill in form with invalid credentials
    const usernameInput = screen.getByLabelText(/用户名/i);
    const passwordInput = screen.getByLabelText(/密码/i);
    const loginButton = screen.getByText(/登录/i);

    fireEvent.change(usernameInput, { target: { value: 'admin' } });
    fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
    fireEvent.click(loginButton);

    // Wait for error to display
    await waitFor(() => {
      expect(api.login).toHaveBeenCalledWith('admin', 'wrongpassword');
    });

    // Check if error message is displayed
    expect(screen.getByText(/用户名或密码错误/i)).toBeInTheDocument();
  });

  test('shows loading state during login', async () => {
    // Mock login with delay
    const mockLogin = jest.fn().mockImplementation(() => {
      return new Promise(resolve => {
        setTimeout(() => {
          resolve({
            token: 'test-token',
            user: { id: 1, username: 'admin', role: 'admin' }
          });
        }, 100);
      });
    });

    api.login = mockLogin;
    Storage.prototype.setItem = jest.fn();

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    // Fill in form and submit
    const usernameInput = screen.getByLabelText(/用户名/i);
    const passwordInput = screen.getByLabelText(/密码/i);
    const loginButton = screen.getByText(/登录/i);

    fireEvent.change(usernameInput, { target: { value: 'admin' } });
    fireEvent.change(passwordInput, { target: { value: 'admin123' } });
    fireEvent.click(loginButton);

    // Check if loading state is shown
    expect(screen.getByText(/登录中.../i)).toBeInTheDocument();

    // Wait for login to complete
    await waitFor(() => {
      expect(api.login).toHaveBeenCalled();
    });
  });
});