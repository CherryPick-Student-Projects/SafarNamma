import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { Place } from '../types';
import { UserProfilePage } from './UserProfilePage';

const mockRemoveFavorite = vi.fn();
let mockFavorites: Place[] = [];

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'user',
      bio: 'Weekend explorer',
      avatar_url: '',
      created_at: '2026-01-15T00:00:00.000Z',
    },
    updateUser: vi.fn(),
  }),
}));

vi.mock('../context/FavoritesContext', () => ({
  useFavorites: () => ({
    favorites: mockFavorites,
    removeFavorite: (id: number) => mockRemoveFavorite(id),
  }),
}));

vi.mock('../api/client', () => ({
  submissionsApi: {
    getUserSubmissions: vi.fn().mockResolvedValue([]),
  },
  groupsApi: {
    getMyTrips: vi.fn().mockResolvedValue([]),
  },
  placesApi: {
    getPlaces: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../hooks/useLenis', () => ({
  setScrollLocked: vi.fn(),
}));

const sampleFavorites: Place[] = [
  {
    id: 1,
    name: 'Church Street',
    category: 'Cafe',
    state: 'Karnataka',
    description: 'Lively pedestrian stretch with bookshops.',
    is_hidden_gem: false,
  } as Place,
  {
    id: 2,
    name: 'Nandi Hills',
    category: 'Viewpoint',
    state: 'Karnataka',
    description: 'Popular sunrise spot near Bengaluru.',
    is_hidden_gem: true,
  } as Place,
  {
    id: 3,
    name: 'City Palace',
    category: 'Heritage',
    state: 'Rajasthan',
    description: 'Historic royal complex.',
    is_hidden_gem: false,
  } as Place,
];

const renderPage = () =>
  render(
    <MemoryRouter>
      <UserProfilePage />
    </MemoryRouter>
  );

describe('UserProfilePage saved places search', () => {
  beforeEach(() => {
    mockFavorites = [...sampleFavorites];
    mockRemoveFavorite.mockClear();

    if (!('IntersectionObserver' in globalThis)) {
      class MockIntersectionObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    }
  });

  it('shows the "no saved places" state when favorites is empty', () => {
    mockFavorites = [];
    renderPage();

    expect(screen.getByText('Nothing saved yet')).toBeInTheDocument();
    expect(screen.queryByLabelText(/search saved places/i)).not.toBeInTheDocument();
  });

  it('filters saved places with fuzzy matching on name (handles typos) and shows count', async () => {
    const user = userEvent.setup();
    renderPage();

    const input = screen.getByLabelText(/search saved places/i);
    await user.type(input, 'chruch');

    expect(screen.getByText('Church Street')).toBeInTheDocument();
    expect(screen.queryByText('Nandi Hills')).not.toBeInTheDocument();
    expect(screen.queryByText('City Palace')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 3');
  });

  it('filters saved places by category', async () => {
    const user = userEvent.setup();
    renderPage();

    const input = screen.getByLabelText(/search saved places/i);
    await user.type(input, 'viewpoint');

    expect(screen.getByText('Nandi Hills')).toBeInTheDocument();
    expect(screen.queryByText('Church Street')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 3');
  });

  it('does not match state or description fields', async () => {
    const user = userEvent.setup();
    renderPage();

    const input = screen.getByLabelText(/search saved places/i);
    await user.type(input, 'Rajasthan');

    expect(screen.getByText('No matching places')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 0 of 3');
  });

  it('handles filler-word queries like "city" instead of treating them as empty', async () => {
    const user = userEvent.setup();
    renderPage();

    const input = screen.getByLabelText(/search saved places/i);
    await user.type(input, 'city');

    expect(screen.getByText('City Palace')).toBeInTheDocument();
    expect(screen.queryByText('Church Street')).not.toBeInTheDocument();
    expect(screen.queryByText('Nandi Hills')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 3');
  });

  it('restores the full list when clicking Clear or pressing Escape', async () => {
    const user = userEvent.setup();
    renderPage();

    const input = screen.getByLabelText(/search saved places/i);
    await user.type(input, 'nandi');
    expect(screen.queryByText('Church Street')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.getByText('Church Street')).toBeInTheDocument();
    expect(screen.getByText('Nandi Hills')).toBeInTheDocument();
    expect(screen.getByText('City Palace')).toBeInTheDocument();

    await user.type(input, 'city');
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('');
    expect(screen.getByText('Church Street')).toBeInTheDocument();
  });

  it('keeps removal working while filtering and updates total count and empty state', async () => {
    const user = userEvent.setup();
    mockRemoveFavorite.mockImplementation((id: number) => {
      mockFavorites = mockFavorites.filter((p) => p.id !== id);
    });

    const { rerender } = renderPage();
    const input = screen.getByLabelText(/search saved places/i);
    await user.type(input, 'nandi');

    const removeBtn = screen.getByRole('button', { name: 'Remove Nandi Hills from saved' });
    await user.click(removeBtn);

    expect(mockRemoveFavorite).toHaveBeenCalledWith(2);

    rerender(
      <MemoryRouter>
        <UserProfilePage />
      </MemoryRouter>
    );

    expect(screen.getByText('No matching places')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Showing 0 of 2');
    const savedTab = screen.getByRole('button', { name: /Saved/i });
    expect(within(savedTab).getByText('2')).toBeInTheDocument();
  });
});
