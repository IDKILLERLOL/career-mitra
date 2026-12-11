'use client';

import React, { useEffect, useState } from 'react';
import { useCopy } from '../../_shared/i18n';
import { useUserSignals } from '../../_shared/shellAdapter';
import type { CollaborationPost, Domain, Openness } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Badge, Button, Card, EmptyState } from '../../_shared/ui/Primitives';
import { WorldTabs } from '../../_shared/ui/WorldTabs';
import { NetworkSubnav } from '../components/NetworkSubnav';
import { getBoardPosts, publishBoardPost } from '../services/networkStore';

export function CollaborationBoardPage() {
  const t = useCopy();
  const { signals } = useUserSignals();
  const [posts, setPosts] = useState<CollaborationPost[]>([]);
  const [building, setBuilding] = useState('');
  const [needs, setNeeds] = useState('');
  const [offering, setOffering] = useState('');
  const [domain, setDomain] = useState<Domain>('tech');
  const [openness, setOpenness] = useState<Openness>('collaboration');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    void getBoardPosts().then(setPosts);
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!building.trim()) return;
    const next = await publishBoardPost({
      authorId: 'me',
      authorName: signals.name || 'You',
      authorRole: signals.degree || signals.stage,
      building: building.trim(),
      needs: needs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      offering: offering
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      openness: [openness],
      city: signals.city,
      domain,
    });
    setPosts(next);
    setBuilding('');
    setNeeds('');
    setOffering('');
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-cm-text">{t('net.sub.board')}</h1>
          <p className="font-body text-body-md text-cm-muted">
            Share what you are building, what you need, and what you can offer.
          </p>
        </div>
        <Button onClick={() => setShowForm((s) => !s)}>
          <Icon name={showForm ? 'close' : 'add'} size="sm" />
          <span>{showForm ? 'Close form' : 'Post availability'}</span>
        </Button>
      </div>

      <WorldTabs />
      <NetworkSubnav />

      {showForm && (
        <Card>
          <form onSubmit={handlePublish} className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-cm-text">
              Publish Your Availability (+25 XP)
            </h2>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-cm-text">What are you building or preparing for?</span>
              <input
                type="text"
                required
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                placeholder="e.g., Building a fintech app — need a React frontend partner"
                className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-text">Skills / help needed (comma-separated)</span>
                <input
                  type="text"
                  value={needs}
                  onChange={(e) => setNeeds(e.target.value)}
                  placeholder="React, UI Design"
                  className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-text">What you are offering</span>
                <input
                  type="text"
                  value={offering}
                  onChange={(e) => setOffering(e.target.value)}
                  placeholder="Backend APIs, Domain Research"
                  className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-text">Domain</span>
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as Domain)}
                  className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-label text-label-md"
                >
                  <option value="tech">Tech</option>
                  <option value="finance">Finance</option>
                  <option value="design">Design</option>
                  <option value="product">Product</option>
                  <option value="medical">Medical</option>
                  <option value="learning">Learning</option>
                  <option value="business">Business</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-text">Open to</span>
                <select
                  value={openness}
                  onChange={(e) => setOpenness(e.target.value as Openness)}
                  className="min-h-[44px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-label text-label-md"
                >
                  <option value="collaboration">Collaboration</option>
                  <option value="mentorship">Mentorship</option>
                  <option value="just-connecting">Just connecting</option>
                </select>
              </label>
            </div>
            <div>
              <Button type="submit">Publish post</Button>
            </div>
          </form>
        </Card>
      )}

      {posts.length === 0 ? (
        <EmptyState
          icon="campaign"
          title="No collaboration posts yet"
          body="Publish what you are working on to attract study partners, hackathon teammates, or co-builders."
          action={
            <Button onClick={() => setShowForm(true)}>
              <Icon name="add" size="sm" />
              <span>Publish your first collaboration post</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {posts.map((post) => (
            <Card key={post.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-label text-label-md text-cm-text">{post.authorName || 'You'}</p>
                  <p className="font-label text-label-sm text-cm-muted">
                    {post.authorRole} {post.city ? `· ${post.city}` : ''} · {post.postedAt}
                  </p>
                </div>
                <Badge tone="primary">{post.domain}</Badge>
              </div>
              <p className="font-headline text-headline-sm text-cm-text">{post.building}</p>
              {post.needs.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="font-label text-label-sm text-cm-muted">Needs:</span>
                  {post.needs.map((n) => (
                    <Badge key={n} tone="warning">
                      {n}
                    </Badge>
                  ))}
                </div>
              )}
              {post.offering.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="font-label text-label-sm text-cm-muted">Offering:</span>
                  {post.offering.map((o) => (
                    <Badge key={o} tone="success">
                      {o}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
