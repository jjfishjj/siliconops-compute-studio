(() => {
  const profiles = {
    training: {
      name: 'AI 模型訓練',
      short: 'GPU 訓練 · 多卡同步',
      summary: 'GPU 執行密集矩陣運算；CPU 負責資料載入與前處理，記憶體承載模型／啟用值等工作集，分散式訓練還要做梯度同步。',
      targets: { cpu: 58, gpu: 88, memory: 76, interconnect: 78 },
      levels: { cpu: 'medium', gpu: 'high', memory: 'high', interconnect: 'high' },
      reasons: {
        cpu: ['資料載入、解碼、增強或批次組裝若供料不及，GPU 可能等待輸入。', '檢查 data-loader 等待時間、CPU 利用率與執行緒佇列。'],
        gpu: ['訓練的主要張量運算與反向傳播仰賴 GPU；GPU 資源不足可能限制整體吞吐。', '檢查 GPU 忙碌比例、kernel 間空檔與記憶體等待。'],
        memory: ['模型參數、啟用值與 optimizer state 會形成工作集；容量或頻寬不足可能導致更小批次或資料搬移。', '檢查記憶體占用、頻寬、OOM 與 offload。'],
        interconnect: ['多 GPU 訓練需要跨卡同步梯度；互連延遲或頻寬不足可能讓計算等待通訊。', '檢查 collective 通訊時間、拓樸與網路壅塞。']
      }
    },
    inference: {
      name: 'LLM 互動推論',
      short: 'Prefill / decode · KV cache',
      summary: 'GPU 負責 prefill 與 decode；記憶體容量及頻寬關係到權重、KV cache 與併發，CPU 處理請求排程和前後處理，互連影響多卡或多節點切分。',
      targets: { cpu: 56, gpu: 82, memory: 90, interconnect: 62 },
      levels: { cpu: 'medium', gpu: 'high', memory: 'high', interconnect: 'medium' },
      reasons: {
        cpu: ['請求路由、tokenization、批次排程與前後處理若排隊，會增加服務端等待。', '檢查請求佇列、CPU 排程與端到端延遲分解。'],
        gpu: ['Prefill／decode 需要 GPU 計算；可用吞吐不足時，排隊與回應延遲可能上升。', '分別觀察 prefill、decode、批次效率與 GPU 空檔。'],
        memory: ['模型權重和 KV cache 需要常駐或快速存取；工作集容量與頻寬會限制上下文或併發空間。', '檢查權重／KV 占用、記憶體頻寬與快取策略。'],
        interconnect: ['模型分片、多 GPU 推論或跨節點服務會增加通訊；網路壅塞可能影響尾端延遲。', '檢查分片通訊、跨節點往返與 P95/P99 延遲。']
      }
    },
    data: {
      name: 'CPU 密集型資料處理',
      short: 'ETL · 解碼 · 特徵工程',
      summary: '非 GPU 加速的清洗、解碼與特徵工程常由 CPU 主導；大工作集可能受記憶體頻寬限制，資料來源與儲存路徑則可能限制供料。',
      targets: { cpu: 90, gpu: 25, memory: 73, interconnect: 58 },
      levels: { cpu: 'high', gpu: 'low', memory: 'medium', interconnect: 'medium' },
      reasons: {
        cpu: ['序列化或多執行緒資料轉換可能受 CPU 核心數、同步與記憶體存取限制。', '檢查每核心利用率、鎖等待、解碼時間與執行緒擴展。'],
        gpu: ['若工作不可平行化或尚未使用 GPU kernel，單純增加 GPU 資源不會自動加速這段流程。', '先確認可加速的運算比例、資料格式及 CPU↔GPU 搬移成本。'],
        memory: ['大型表格、快取與中間結果會提高容量及頻寬需求；資料搬移可能抵銷 CPU 核心增加的效益。', '檢查工作集大小、記憶體頻寬與 page/cache miss。'],
        interconnect: ['來源儲存、網路輸入／輸出或節點間搬運速度不足，可能讓 CPU 等待資料。', '檢查磁碟／物件儲存吞吐、網路佇列與資料管線等待。']
      }
    }
  };

  const resources = [
    { key: 'cpu', label: 'CPU', title: 'CPU 核心／執行緒', unit: 'CPU' },
    { key: 'gpu', label: 'GPU', title: 'GPU 平行運算', unit: 'GPU' },
    { key: 'memory', label: '記憶體', title: '容量／頻寬示意', unit: 'MEM' },
    { key: 'interconnect', label: '互連／I/O', title: '網路／資料路徑示意', unit: 'LINK' }
  ];
  const levelNames = { low: '相對低', medium: '相對中', high: '相對高' };
  const inputFor = key => document.querySelector(`[data-planner-resource="${key}"]`);
  let selected = 'training';

  function currentValues() {
    return Object.fromEntries(resources.map(resource => [resource.key, Number(inputFor(resource.key).value)]));
  }

  function renderMatrix() {
    const rows = Object.entries(profiles).map(([key, profile]) => {
      const selectedClass = key === selected ? ' class="is-selected"' : '';
      const cells = resources.map(resource => {
        const level = profile.levels[resource.key];
        return `<td><span class="planner-level" data-level="${level}" aria-label="${levelNames[level]}"><i></i><i></i><i></i><span>${levelNames[level]}</span></span></td>`;
      }).join('');
      return `<tr${selectedClass}><td>${profile.name}</td>${cells}</tr>`;
    }).join('');
    document.querySelector('#plannerMatrixBody').innerHTML = rows;
  }

  function renderScenario() {
    const profile = profiles[selected];
    document.querySelector('#plannerCurrentScenario').textContent = profile.name;
    document.querySelector('#plannerScenarioSummary').textContent = profile.summary;
    document.querySelectorAll('[data-planner-scenario]').forEach(button => {
      const active = button.dataset.plannerScenario === selected;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderMatrix();
    renderDiagnosis();
  }

  function renderDiagnosis() {
    const profile = profiles[selected];
    const values = currentValues();
    const gapLimit = 15;
    const gaps = resources.filter(resource => profile.targets[resource.key] - values[resource.key] >= gapLimit);
    const panel = document.querySelector('#plannerDiagnosis');
    const state = document.querySelector('#plannerState');
    const title = document.querySelector('#plannerDiagnosisTitle');
    const summary = document.querySelector('#plannerDiagnosisSummary');
    const findings = document.querySelector('#plannerFindings');

    if (gaps.length) {
      panel.classList.add('has-gaps');
      state.textContent = 'POTENTIAL LIMITER · TEACHING HEURISTIC';
      title.textContent = gaps.length === 1 ? `留意 ${gaps[0].label} 資源缺口` : `留意 ${gaps.length} 個可能受限面向`;
      summary.textContent = `目前配置指數比「${profile.name}」的情境示意起始值低至少 ${gapLimit} 點。這只指出值得檢查的面向，不代表已量出真實瓶頸或效能影響。`;
      findings.innerHTML = gaps.map(resource => {
        const gap = profile.targets[resource.key] - values[resource.key];
        const [reason, check] = profile.reasons[resource.key];
        return `<article class="planner-finding"><div class="planner-finding-head"><strong>${resource.label} · 值得檢查</strong><span class="planner-gap">示意差距 ${gap}</span></div><p>${reason}</p><span class="planner-check"><b>可量測：</b>${check}</span></article>`;
      }).join('');
    } else {
      panel.classList.remove('has-gaps');
      state.textContent = 'NO LARGE GAP FLAGGED · TEACHING HEURISTIC';
      title.textContent = '此組示意值沒有觸發缺口提示';
      summary.textContent = `各項配置指數未低於「${profile.name}」的示意起始值 ${gapLimit} 點以上。這不等同最佳化或實際系統已平衡。`;
      findings.innerHTML = '<article class="planner-finding"><div class="planner-finding-head"><strong>仍需用真實工作負載驗證</strong></div><p>用 profiler 或 tracing 對照等待時間、吞吐、尾延遲、記憶體使用及通訊／I/O；不要把示意點數當成部署建議。</p></article>';
    }
  }

  function renderControls() {
    const profile = profiles[selected];
    resources.forEach(resource => {
      const input = inputFor(resource.key);
      const value = Number(input.value);
      document.querySelector(`#planner-${resource.key}-value`).textContent = value;
      document.querySelector(`#planner-${resource.key}-fill`).style.width = `${value}%`;
      document.querySelector(`#planner-${resource.key}-marker`).style.left = `${profile.targets[resource.key]}%`;
      document.querySelector(`#planner-${resource.key}-target`).textContent = `情境起始值 ${profile.targets[resource.key]}`;
    });
    renderDiagnosis();
  }

  document.querySelectorAll('[data-planner-scenario]').forEach(button => {
    button.addEventListener('click', () => {
      selected = button.dataset.plannerScenario;
      renderScenario();
      renderControls();
    });
  });
  resources.forEach(resource => inputFor(resource.key).addEventListener('input', renderControls));
  document.querySelector('#plannerLoadPreset').addEventListener('click', () => {
    resources.forEach(resource => { inputFor(resource.key).value = profiles[selected].targets[resource.key]; });
    renderControls();
  });

  renderScenario();
  renderControls();
})();
