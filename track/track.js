
// LUMID INEX — CLIENT PROJECT TRACKING
// Requires supabase-config.js to load before this file.
// Expected global client: supabaseClient

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  function showMessage(message, isError = true) {
    const el = $('trackMsg');
    if (!el) return;

    el.textContent = message;
    el.style.display = message ? 'block' : 'none';
    el.classList.toggle('error', isError);
    el.classList.toggle('success', !isError);
  }

  function formatDate(value) {
    if (!value) return '—';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function formatDateTime(value) {
    if (!value) return '';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  }

  function safeUrl(value) {
    if (typeof value !== 'string') return '';

    try {
      const url = new URL(value, window.location.href);

      return ['http:', 'https:'].includes(url.protocol)
        ? url.href
        : '';
    } catch {
      return '';
    }
  }

  function normalizeMedia(items) {
    if (!Array.isArray(items)) return [];

    return items.map((item) => {
      if (typeof item === 'string') {
        return {
          url: item,
          uploaded_at: null
        };
      }

      if (item && typeof item === 'object') {
        return {
          url: item.url || item.publicUrl || item.public_url || '',
          uploaded_at: item.uploaded_at || item.created_at || null
        };
      }

      return null;
    }).filter((item) => item && safeUrl(item.url));
  }

  function setText(id, value) {
    const el = $(id);

    if (el) {
      el.textContent =
        value == null || value === ''
          ? '—'
          : String(value);
    }
  }

  // RENDER PROJECT MILESTONES
  function renderMilestones(project) {
    const card = $('trackMilestonesCard');
    const list = $('trackMilestonesList');

    if (!card || !list) return;

    const milestones = Array.isArray(project.milestones)
      ? project.milestones
      : [];

    list.replaceChildren();

    if (!milestones.length) {
      card.style.display = 'none';
      return;
    }

    card.style.display = 'block';

    milestones.forEach((milestone) => {
      const item = document.createElement('div');
      item.className = 'track-milestone-item';

      const status = String(
        milestone.status || 'pending'
      ).toLowerCase();

      const dot = document.createElement('span');

      dot.className =
        `track-milestone-dot ${
          ['done', 'active', 'pending'].includes(status)
            ? status
            : 'pending'
        }`;

      const body = document.createElement('div');
      body.className = 'track-milestone-body';

      const name = document.createElement('strong');
      name.textContent =
        milestone.name || 'Project milestone';

      const detail = document.createElement('p');

      const statusText =
        status === 'done'
          ? 'Completed'
          : status === 'active'
            ? 'In progress'
            : 'Upcoming';

      detail.textContent = milestone.date
        ? `${statusText} · ${formatDate(milestone.date)}`
        : statusText;

      body.append(name, detail);
      item.append(dot, body);

      list.appendChild(item);
    });
  }

  // RENDER PROJECT PHOTOS AND VIDEOS
  function renderMedia(project) {
    const card = $('trackPhotosCard');
    const grid = $('trackPhotosGrid');

    if (!card || !grid) return;

    const photos = normalizeMedia(project.photos);
    const videos = normalizeMedia(project.videos);

    const media = [
      ...photos.map((item) => ({
        ...item,
        type: 'image'
      })),

      ...videos.map((item) => ({
        ...item,
        type: 'video'
      }))
    ].sort((a, b) => {
      const aTime = a.uploaded_at
        ? new Date(a.uploaded_at).getTime()
        : 0;

      const bTime = b.uploaded_at
        ? new Date(b.uploaded_at).getTime()
        : 0;

      return bTime - aTime;
    });

    grid.replaceChildren();

    if (!media.length) {
      card.style.display = 'none';
      return;
    }

    card.style.display = 'block';

    media.forEach((item) => {
      const wrapper = document.createElement('figure');
      wrapper.className = 'track-media-item';

      if (item.type === 'image') {
        const link = document.createElement('a');

        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        link.setAttribute(
          'aria-label',
          'Open project progress photo'
        );

        const img = document.createElement('img');

        img.src = item.url;
        img.alt = 'Project progress photo';
        img.loading = 'lazy';

        img.addEventListener('error', () => {
          wrapper.classList.add('media-load-error');
          img.alt = 'Photo could not be loaded';
        });

        link.appendChild(img);
        wrapper.appendChild(link);

      } else {
        const video = document.createElement('video');

        video.src = item.url;
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;

        video.addEventListener('error', () => {
          wrapper.classList.add('media-load-error');
        });

        wrapper.appendChild(video);
      }

      if (item.uploaded_at) {
        const caption = document.createElement('figcaption');

        caption.textContent = formatDateTime(
          item.uploaded_at
        );

        wrapper.appendChild(caption);
      }

      grid.appendChild(wrapper);
    });
  }

  // DISPLAY PROJECT INFORMATION
  function renderProject(project) {
    setText('trackProjectId', project.project_id);
    setText('trackClientName', project.client_name);

    const meta = [
      project.project_type,

      project.location,

      project.start_date
        ? `Started ${formatDate(project.start_date)}`
        : '',

      project.estimated_end
        ? `Estimated completion ${formatDate(project.estimated_end)}`
        : ''

    ].filter(Boolean);

    const metaEl = $('trackProjectMeta');

    if (metaEl) {
      metaEl.textContent = meta.join(' · ');
    }

    const rawPct = Number(project.completion_pct);

    const pct = Number.isFinite(rawPct)
      ? Math.min(100, Math.max(0, rawPct))
      : 0;

    setText('trackProgressPct', `${pct}%`);

    const fill = $('trackProgressFill');

    if (fill) {
      fill.style.width = '0%';

      requestAnimationFrame(() => {
        fill.style.width = `${pct}%`;
      });
    }

    const stage = $('trackCurrentStage');

    if (stage) {
      stage.textContent =
        project.current_stage || 'Project not yet started';

      stage.style.display =
        project.current_stage ? 'block' : 'none';
    }

    const notes = $('trackNotes');

    if (notes) {
      notes.textContent = project.notes || '';

      notes.style.display =
        project.notes ? 'block' : 'none';
    }

    renderMilestones(project);
    renderMedia(project);

    const result = $('trackResult');

    if (result) {
      result.style.display = 'block';
      result.classList.add('visible');
    }

    showMessage(
      'Project details loaded successfully.',
      false
    );
  }

  // LOOK UP PROJECT FROM SUPABASE
  async function lookupProject(event) {
    if (event) {
      event.preventDefault();
    }

    const input = $('trackIdInput');
    const button = $('trackLookupBtn');
    const result = $('trackResult');

    const projectId = input
      ? input.value.trim().toUpperCase()
      : '';

    if (!projectId) {
      showMessage('Please enter your Project ID.');
      return;
    }

    if (
      typeof supabaseClient === 'undefined' ||
      !supabaseClient
    ) {
      console.error(
        'Supabase client is not available. Check supabase-config.js load order and configuration.'
      );

      showMessage(
        'The tracking service is temporarily unavailable. Please try again later.'
      );

      return;
    }

    if (button) {
      button.disabled = true;
      button.textContent = 'Searching…';
    }

    showMessage('');

    if (result) {
      result.classList.remove('visible');
      result.style.display = 'none';
    }

    try {
      const { data, error } = await supabaseClient
        .from('projects')
        .select(
          'project_id, client_name, project_type, location, start_date, estimated_end, completion_pct, current_stage, notes, milestones, photos, videos, updated_at, created_at, is_visible'
        )
        .eq('project_id', projectId)
        .eq('is_visible', true)
        .maybeSingle();

      if (error) {
        console.error(
          'Supabase project lookup failed:',
          error
        );

        showMessage(
          'We could not retrieve this project right now. Please try again or contact Lumid INEX on WhatsApp.'
        );

        return;
      }

      if (!data) {
        showMessage(
          'We couldn’t find a visible project with that ID. Please check the ID and try again, or contact us on WhatsApp.'
        );

        return;
      }

      renderProject(data);

    } catch (error) {
      console.error(
        'Unexpected tracking error:',
        error
      );

      showMessage(
        'Something went wrong while loading your project. Please try again.'
      );

    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = 'Track Project';
      }
    }
  }

  // MAKE FUNCTION AVAILABLE TO HTML ONSUBMIT
  window.lookupProject = lookupProject;

  // AUTOMATIC LOOKUP WHEN URL CONTAINS ?id=PROJECT_ID
  document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(
      window.location.search
    );

    const projectId = params.get('id');

    if (projectId && $('trackIdInput')) {
      $('trackIdInput').value = projectId;
      lookupProject();
    }
  });

})();
