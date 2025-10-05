const searchForm = document.getElementById('searchForm');
    const usernameInput = document.getElementById('username');
    const statusEl = document.getElementById('status');
    const resultArea = document.getElementById('resultArea');

    function setStatus(text, kind='') {
      statusEl.className = kind;
      statusEl.textContent = text;
    }

    function clearResult() {
      resultArea.innerHTML = '';
    }

    async function fetchJson(url) {
      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json().catch(()=>({message:res.statusText}));
        const err = new Error(data.message || 'Request failed');
        err.status = res.status;
        throw err;
      }
      return res.json();
    }

    async function searchUser(username) {
      clearResult();
      setStatus('Loading…', 'loading');

      try {
        // fetch user profile
        const user = await fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}`);

        // fetch user's repos (paginated; we will fetch first 100 repos for simplicity)
        const repos = await fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100`);

        setStatus('', '');

        // Build UI
        const wrapper = document.createElement('div');
        wrapper.className = 'result';

        const avatar = document.createElement('img');
        avatar.src = user.avatar_url;
        avatar.alt = user.login + ' avatar';
        avatar.className = 'avatar';

        const info = document.createElement('div');
        info.className = 'info';

        const title = document.createElement('h2');
        title.textContent = (user.name || user.login);

        const meta = document.createElement('div');
        meta.className = 'meta';
        meta.innerHTML = `
          <strong>@${user.login}</strong> • ${user.location || '—'}<br>
          ${user.bio ? user.bio + '<br>' : ''}
          Followers: ${user.followers} • Following: ${user.following} • Public repos: ${user.public_repos}
        `;

        const links = document.createElement('div');
        links.style.marginTop = '8px';
        const profLink = document.createElement('a');
        profLink.href = user.html_url;
        profLink.target = '_blank';
        profLink.rel = 'noopener';
        profLink.textContent = 'View on GitHub';
        links.appendChild(profLink);

        info.appendChild(title);
        info.appendChild(meta);
        info.appendChild(links);

        wrapper.appendChild(avatar);
        wrapper.appendChild(info);

        resultArea.appendChild(wrapper);

        // Show top 5 repos by stargazers (desc)
        if (Array.isArray(repos) && repos.length) {
          const sorted = repos.slice().sort((a,b)=> (b.stargazers_count || 0) - (a.stargazers_count || 0));
          const top = sorted.slice(0, 5);

          const reposContainer = document.createElement('div');
          reposContainer.className = 'repos';
          const heading = document.createElement('h3');
          heading.textContent = 'Top repositories';
          reposContainer.appendChild(heading);

          for (const r of top) {
            const rdiv = document.createElement('div');
            rdiv.className = 'repo';
            rdiv.innerHTML = `
              <div style="display:flex;justify-content:space-between;align-items:center">
                <a href="${r.html_url}" target="_blank" rel="noopener" style="font-weight:600">${r.name}</a>
                <span class="small">★ ${r.stargazers_count || 0}</span>
              </div>
              <div class="small" style="margin-top:6px">${r.description || ''}</div>
            `;
            reposContainer.appendChild(rdiv);
          }
          resultArea.appendChild(reposContainer);
        }

      } catch (err) {
        clearResult();
        if (err.status === 404) {
          setStatus('User not found (404). Check the username and try again.', 'error');
        } else {
          setStatus('Error: ' + (err.message || 'Request failed'), 'error');
        }
      }
    }

    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = usernameInput.value.trim();
      if (!username) return;
      searchUser(username);
    });
