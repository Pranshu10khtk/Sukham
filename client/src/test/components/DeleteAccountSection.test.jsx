import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import DeleteAccountSection from '../../components/DeleteAccountSection';
import * as authContext from '../../context/AuthContext';
import * as authService from '../../services/authService';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Component Test: DeleteAccountSection', () => {
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(authContext, 'useAuth').mockReturnValue({
      user: { name: 'Sadhak User', email: 'sadhak@sukham.local' },
      logout: mockLogout,
    });
  });

  it('renders the Delete Account section with warning badge and permanent warning message', () => {
    render(
      <BrowserRouter>
        <DeleteAccountSection />
      </BrowserRouter>
    );

    expect(screen.getByText(/Warning/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: /Delete Account/i })).toBeInTheDocument();
    expect(
      screen.getByText(/Permanently delete your Sukham account and all associated data/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Initiate permanent account deletion/i })
    ).toBeInTheDocument();
  });

  it('shows confirmation dialog when Delete Account trigger button is clicked without deleting immediately', () => {
    render(
      <BrowserRouter>
        <DeleteAccountSection />
      </BrowserRouter>
    );

    const triggerBtn = screen.getByRole('button', { name: /Initiate permanent account deletion/i });
    fireEvent.click(triggerBtn);

    expect(screen.getByText(/Are you completely sure\?/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Yes, Delete My Account/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
    // Verify deleteAccount has NOT been called yet
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('cancels confirmation when Cancel button is clicked', () => {
    render(
      <BrowserRouter>
        <DeleteAccountSection />
      </BrowserRouter>
    );

    const triggerBtn = screen.getByRole('button', { name: /Initiate permanent account deletion/i });
    fireEvent.click(triggerBtn);

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);

    expect(screen.queryByText(/Are you completely sure\?/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Initiate permanent account deletion/i })
    ).toBeInTheDocument();
  });

  it('calls deleteAccount service and logs out when user confirms deletion', async () => {
    const deleteSpy = vi.spyOn(authService, 'deleteAccount').mockResolvedValue({ message: 'Deleted' });

    render(
      <BrowserRouter>
        <DeleteAccountSection />
      </BrowserRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Initiate permanent account deletion/i }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, Delete My Account/i }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledTimes(1);
      expect(mockLogout).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });
});
