import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Clock,
  Heart,
  Play,
  Share2,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { PosterArt } from '../components/PosterArt';
import { MovieCard } from '../components/MovieCard';
import { apiRequest, formatDuration } from '../lib/api';

interface MovieDetailsPageProps {
  slug: string;
}

export const MovieDetailsPage: React.FC<MovieDetailsPageProps> = ({ slug }) => {
  const {
    movies,
    reviews,
    today,
    navigate,
    wishlist,
    toggleWishlist,
    comingSoonAlerts,
    toggleComingSoonNotify,
    setTrailerMovie,
    showToast,
    user,
    authToken,
    refreshBootstrap,
  } = useCinevora();

  const movie = useMemo(
    () => movies.find((m) => m.slug === slug || m.id === slug),
    [movies, slug],
  );

  const [reviewRating, setReviewRating] = useState(9);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (movie) {
      document.title = `${movie.title} — Book Tickets on CINEVORA 360`;
    }
  }, [movie]);

  if (!movie) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-white">Movie Not Found</h1>
        <p className="mt-2 text-sm text-white/60">
          The requested movie title does not exist in our catalogue.
        </p>
        <button
          type="button"
          onClick={() => navigate('/movies')}
          className="mt-6 rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          Browse All Movies
        </button>
      </div>
    );
  }

  const isComingSoon = movie.status === 'coming_soon';
  const isWishlisted = wishlist.includes(movie.id);
  const isNotified = comingSoonAlerts.includes(movie.id);

  const movieReviews = reviews.filter((r) => r.movieId === movie.id);
  const relatedMovies = movies
    .filter((m) => m.id !== movie.id && m.category === movie.category && m.status === movie.status)
    .slice(0, 5);

  const daysUntilRelease = (() => {
    const [y1, m1, d1] = today.split('-').map(Number);
    const [y2, m2, d2] = movie.releaseDate.split('-').map(Number);
    return Math.max(1, Math.ceil((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000));
  })();

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    showToast('Movie link copied to clipboard!', 'success');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) {
      showToast('Please sign in to post a movie review.', 'info');
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        token: authToken,
        body: { movieId: movie.id, rating: reviewRating, comment: reviewComment },
      });
      setReviewComment('');
      await refreshBootstrap();
      showToast('Your review has been published!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div>
      {/* Full-Width Cinematic Banner */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#101014]">
        <div className="absolute inset-0">
          <PosterArt movie={movie} variant="banner" className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101014] via-[#101014]/88 to-[#101014]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101014] via-transparent to-[#101014]/50" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate('/movies')}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Movies</span>
          </button>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 items-start">
            {/* Poster */}
            <div className="md:col-span-4 lg:col-span-3">
              <PosterArt
                movie={movie}
                variant="poster"
                className="aspect-[3/4] w-full max-w-[280px] rounded-xl border border-white/15 shadow-2xl"
              />
            </div>

            {/* Movie Info & Booking CTA */}
            <div className="md:col-span-8 lg:col-span-9 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#F5C518]">
                  {isComingSoon ? 'Coming Soon · Booking Locked Until Release' : 'Now Showing · Demo Listing'} ·{' '}
                  {movie.category} · {movie.ageRating}
                </p>
                <h1 className="mt-1.5 font-display text-3xl font-extrabold text-white sm:text-5xl">
                  {movie.title}
                </h1>
              </div>

              {/* Clean metadata strip */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
                {!isComingSoon ? (
                  <span className="flex items-center gap-1.5 font-mono font-bold text-[#F5C518] tabular-nums">
                    <Star className="h-4 w-4 fill-[#F5C518]" />
                    {movie.rating.toFixed(1)} / 10
                    <span className="font-sans text-xs font-normal text-white/55">
                      ({movie.votes.toLocaleString('en-IN')} demo votes)
                    </span>
                  </span>
                ) : (
                  <span className="font-mono font-semibold text-[#F5C518] tabular-nums">
                    Releasing in {daysUntilRelease} days
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-white/50" />
                  {formatDuration(movie.durationMins)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-white/50" />
                  {movie.releaseDate}
                </span>
              </div>

              <div className="space-y-1.5 text-sm text-white/75">
                <p>
                  <span className="text-white/50">Languages:</span> {movie.languages.join(', ')}
                </p>
                <p>
                  <span className="text-white/50">Available Formats:</span> {movie.formats.join(' / ')}
                </p>
                <p>
                  <span className="text-white/50">Director:</span> {movie.director} ·{' '}
                  <span className="text-white/50">Producer:</span> {movie.producer}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isComingSoon ? (
                  <button
                    type="button"
                    onClick={() => toggleComingSoonNotify(movie.id)}
                    className={`flex items-center gap-2 rounded-lg px-7 py-3.5 text-sm font-bold transition-colors cursor-pointer ${
                      isNotified
                        ? 'bg-[#22C55E] text-[#101014]'
                        : 'bg-[#E50914] text-white hover:bg-[#C80812]'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                    <span>{isNotified ? 'Release Reminder Enabled' : 'Notify Me on Release'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(`/book/${movie.slug}`)}
                    className="flex items-center gap-2 rounded-lg bg-[#E50914] px-8 py-3.5 text-sm font-bold text-white hover:bg-[#C80812] transition-colors cursor-pointer"
                  >
                    <Ticket className="h-4 w-4" />
                    <span>Book Tickets</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setTrailerMovie(movie)}
                  className="flex items-center gap-2 rounded-lg border border-white/20 bg-[#18181F] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#24242C] cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>Watch Trailer</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(movie.id)}
                  className={`flex items-center gap-2 rounded-lg border px-4 py-3.5 text-sm font-medium transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'border-[#E50914] bg-[#E50914]/15 text-white'
                      : 'border-white/15 bg-[#18181F] text-white/80 hover:text-white'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#E50914] text-[#E50914]' : ''}`} />
                  <span>{isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share movie"
                  className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#18181F] px-4 py-3.5 text-sm font-medium text-white/80 hover:text-white cursor-pointer"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Synopsis, Cast & Crew, Reviews, Related Movies */}
      <div className="mx-auto max-w-[1380px] space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            <section>
              <h2 className="font-display text-2xl font-bold text-white">About the Movie</h2>
              <p className="mt-3 text-base leading-relaxed text-white/75">{movie.description}</p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-bold text-white">Cast & Crew</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {movie.cast.map((member) => (
                  <div
                    key={member.name}
                    className="rounded-xl border border-white/8 bg-[#18181F] p-4"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#24242C] text-xs font-bold text-[#F5C518]">
                      {member.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                    </div>
                    <p className="mt-3 text-sm font-semibold text-white">{member.name}</p>
                    <p className="text-xs text-white/55">{member.role}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Customer Reviews & Write Review */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#18181F] p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">Customer Reviews</h2>
                <span className="flex items-center gap-1 text-xs text-white/55">
                  <Users className="h-3.5 w-3.5" />
                  {movieReviews.length} review{movieReviews.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {movieReviews.length === 0 ? (
                  <p className="text-xs text-white/55">
                    Be the first viewer to share your impression of {movie.title}.
                  </p>
                ) : (
                  movieReviews.map((r) => (
                    <div key={r.id} className="rounded-xl border border-white/8 bg-[#101014] p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">
                          {r.authorName} · {r.authorCity}
                        </span>
                        <span className="font-mono text-[#F5C518] tabular-nums">{r.rating}/10</span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-white/75">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleReviewSubmit} className="mt-6 space-y-3 border-t border-white/8 pt-5">
                <h3 className="text-sm font-semibold text-white">Write a Review</h3>
                <div className="flex items-center gap-3">
                  <label htmlFor="review-rating" className="text-xs text-white/65">
                    Your Rating:
                  </label>
                  <select
                    id="review-rating"
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="rounded-lg border border-white/12 bg-[#101014] px-2.5 py-1.5 text-xs text-white"
                  >
                    {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} / 10
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={user ? 'Share your cinema experience...' : 'Sign in to post your review...'}
                  className="w-full rounded-lg border border-white/12 bg-[#101014] p-3 text-xs text-white placeholder-white/40"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C80812] disabled:opacity-50 cursor-pointer"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Related Movies */}
        {relatedMovies.length > 0 && (
          <section>
            <h2 className="mb-5 font-display text-2xl font-bold text-white">
              More in {movie.category}
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {relatedMovies.map((m) => (
                <MovieCard key={m.id} movie={m} today={today} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
