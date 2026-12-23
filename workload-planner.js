(() => {
  const profiles = {
    training: {
      name: 'AI 模型訓練',
      summary: 'GPU 執行主要張量運算；CPU 處理資料載入與前處理，記憶體承載模型、啟用值與 optimizer state。分散式訓練還會增加跨卡同步與資料供應需求。',
      levels: { cpu: 'medium', gpu: 'high', memory: 'high', interconnect: 'high', io: 'high' },
      reasons: {
        cpu: ['資料載入、解碼、增強或批次組裝若供料不及，GPU 可能等待輸入。', '檢查 data-loader 等待時間、CPU 利用率與執行緒佇列。'],
        gpu: ['訓練的主要張量運算與反向傳播仰賴 GPU；不同模型與精度會改變實際需求。', '檢查 GPU 忙碌比例、kernel 間空檔與記憶體等待。'],
        memory: ['模型參數、啟用值與 optimizer state 形成工作集；容量或頻寬受限會影響批次及資料搬移。', '檢查記憶體占用、頻寬、OOM 與 offload。'],
        interconnect: ['多 GPU 訓練需要跨卡同步梯度；通訊延遲或壅塞可能讓計算等待。', '檢查 collective 通訊時間、拓樸與網路壅塞。'],
        io: ['訓練資料供應、檢查點讀寫或資料集解碼若跟不上，可能讓加速器閒置。', '檢查儲存讀取佇列、資料載入等待與 checkpoint 寫入時間。']
      }
    },
    inference: {
      name: 'LLM 互動推論',
      summary: 'GPU 執行 prefill 與 decode；記憶體放置權重與 KV cache，CPU 處理請求排程。多卡切分會加重互連需求，模型載入與請求資料則走 I/O 路徑。',
      levels: { cpu: 'medium', gpu: 'high', memory: 'high', interconnect: 'medium', io: 'medium' },
      reasons: {
        cpu: ['請求路由、tokenization、批次排程與前後處理若排隊，會增加服務端等待。', '檢查請求佇列、CPU 排程與端到端延遲分解。'],
        gpu: ['Prefill／decode 需要 GPU 計算；可用吞吐不足時，排隊與回應延遲可能上升。', '分別觀察 prefill、decode、批次效率與 GPU 空檔。'],
        memory: ['模型權重和 KV cache 需要常駐或快速存取；工作集容量與頻寬會影響上下文或併發空間。', '檢查權重／KV 占用、記憶體頻寬與快取策略。'],
        interconnect: ['模型分片、多 GPU 推論或跨節點服務會增加通訊；網路壅塞可能影響尾端延遲。', '檢查分片通訊、跨節點往返與 P95/P99 延遲。'],
        io: ['模型載入、日誌或外部資料存取若排隊，可能拉長啟動或請求處理時間。', '檢查模型載入時間、儲存佇列與請求資料路徑。']
      }
    },
    data: {
      name: 'CPU 密集型資料處理',
      summary: '清洗、解碼、序列化與特徵工程常由 CPU 主導；大型工作集增加記憶體壓力，資料來源、儲存和節點間搬運也可能限制供料。',
      levels: { cpu: 'high', gpu: 'low', memory: 'medium', interconnect: 'low', io: 'high' },
      reasons: {
        cpu: ['序列化或多執行緒資料轉換可能受 CPU 核心、同步與記憶體存取限制。', '檢查每核心利用率、鎖等待、解碼時間與執行緒擴展。'],
        gpu: ['若工作不可平行化或尚未使用 GPU kernel，增加 GPU 資源不會自動加速這段流程。', '確認可加速的運算比例、資料格式及 CPU↔GPU 搬移成本。'],
        memory: ['大型表格、快取與中間結果增加容量及頻寬需求；資料搬移可能抵銷核心增加的效益。', '檢查工作集大小、記憶體頻寬與 page/cache miss。'],
        interconnect: ['若工作集中於單節點，跨節點互連未必是主要需求；分散式資料處理則需另行評估。', '檢查節點間傳輸是否真的占用端到端時間。'],
        io: ['來源儲存、網路輸入／輸出速度不足時，CPU 可能因等待資料而閒置。', '檢查磁碟／物件儲存吞吐、網路佇列與資料管線等待。']
      }
    },
    rag: {
      name: 'RAG 檢索增強生成',
      summary: 'RAG 串接檢索、向量資料、上下文組裝與生成。此輪廓假設自管檢索與模型服務；若生成模型使用外部 API，GPU 需求可能下降，服務間網路與資料存取仍需評估。',
      levels: { cpu: 'medium', gpu: 'high', memory: 'high', interconnect: 'high', io: 'high' },
      reasons: {
        cpu: ['查詢前處理、向量檢索、重排與上下文組裝會使用 CPU；排程或檢索佇列可能增加延遲。', '檢查檢索／重排時間、請求佇列與 CPU 排程。'],
        gpu: ['自管生成模型或重排模型可使用 GPU；外部託管模型或輕量流程會改變這項需求。', '分開量測生成、embedding、重排與檢索階段的裝置使用。'],
        memory: ['模型權重、KV cache、向量索引與快取競爭記憶體；資料常駐策略會影響檢索路徑。', '檢查索引與快取常駐量、權重／KV 占用及 page/cache miss。'],
        interconnect: ['應用、向量資料庫、重排服務與生成服務可能分開部署；服務間往返會累積延遲。', '追蹤各服務呼叫、網路往返、佇列與端到端 P95/P99。'],
        io: ['文件、向量索引、metadata 與日誌的讀寫可能成為檢索等待來源。', '檢查向量資料庫查詢、索引載入、儲存佇列與快取命中。']
      }
    },
    finetune: {
      name: '模型微調（Fine-tuning）',
      summary: '微調需求受全參數或參數高效方法、模型大小、序列長度與並行策略影響。GPU／記憶體常是重要考量，分散式訓練、資料載入與檢查點也會牽涉互連及 I/O。',
      levels: { cpu: 'medium', gpu: 'high', memory: 'high', interconnect: 'high', io: 'high' },
      reasons: {
        cpu: ['資料整理、tokenization、批次準備與排程若供料不及，訓練裝置可能等待。', '檢查 data-loader 等待時間、CPU 利用率與 tokenization 佇列。'],
        gpu: ['前向／反向運算使用 GPU；微調方法與模型結構會改變可平行化工作量。', '檢查 GPU 忙碌比例、訓練步驟時間與 kernel 空檔。'],
        memory: ['權重、啟用值、梯度、optimizer state 或 adapter 會形成不同工作集。', '檢查各類記憶體占用、頻寬、OOM 與 offload。'],
        interconnect: ['模型或資料平行可能引入梯度／參數通訊；單卡或小型微調則可能不需要同等互連。', '檢查 collective 通訊比例、拓樸與跨卡等待。'],
        io: ['訓練資料讀取與 checkpoint 儲存可能干擾持續訓練或恢復速度。', '檢查資料讀取等待、checkpoint 時間與儲存佇列。']
      }
    },
    vision: {
      name: '視覺模型（訓練／推論）',
      summary: '影像與影片流程包含解碼、增強、模型運算與資料輸出。解析度、批次、模型架構與訓練或推論模式會改變 CPU、GPU、記憶體及資料路徑需求。',
      levels: { cpu: 'medium', gpu: 'high', memory: 'medium', interconnect: 'medium', io: 'high' },
      reasons: {
        cpu: ['影像／影片解碼、增強、尺寸轉換與批次組裝若供料不及，GPU 可能等待。', '檢查解碼時間、data-loader 等待與 CPU 執行緒利用率。'],
        gpu: ['卷積、注意力或其他視覺模型運算常映射至 GPU；工作模式和模型架構會影響需求。', '檢查 GPU 忙碌比例、kernel 空檔與每批處理時間。'],
        memory: ['影像解析度、批次、特徵圖與模型權重形成工作集；訓練和推論占用方式不同。', '檢查記憶體占用、頻寬、批次變化與 OOM。'],
        interconnect: ['多 GPU 訓練或分散式影片處理會增加跨卡／節點通訊；單卡推論需求可能較低。', '檢查同步等待、拓樸與節點間資料移動。'],
        io: ['影像／影片資料集讀取、隨機取樣與結果寫回可能受儲存吞吐或佇列限制。', '檢查資料讀取等待、儲存佇列與快取命中。']
      }
    }
  };

  const resources = [
    { key: 'cpu', label: 'CPU', title: 'CPU 核心／執行緒' },
    { key: 'gpu', label: 'GPU', title: 'GPU 平行運算' },
    { key: 'memory', label: '記憶體', title: '容量／頻寬示意' },
    { key: 'interconnect', label: '互連／網路', title: '跨卡／節點通訊' },
    { key: 'io', label: '儲存／I/O', title: '資料讀寫與供應' }
  ];
  const levelNames = { low: '相對低', medium: '相對中', high: '相對高' };
  const levelOrder = { low: 0, medium: 1, high: 2 };
  const presetPoints = { low: 20, medium: 50, high: 80 };
  const inputFor = key => document.querySelector(`[data-planner-resource="${key}"]`);
  let selected = 'training';

  function currentValues() {
    return Object.fromEntries(resources.map(resource => [resource.key, Number(inputFor(resource.key).value)]));
  }

  function levelFor(value) {
    if (value < 34) return 'low';
    if (value < 67) return 'medium';
    return 'high';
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
  }

  function renderDiagnosis() {
    const profile = profiles[selected];
    const values = currentValues();
    const gaps = resources.filter(resource => levelOrder[levelFor(values[resource.key])] < levelOrder[profile.levels[resource.key]]);
    const panel = document.querySelector('#plannerDiagnosis');
    const state = document.querySelector('#plannerState');
    const title = document.querySelector('#plannerDiagnosisTitle');
    const summary = document.querySelector('#plannerDiagnosisSummary');
    const findings = document.querySelector('#plannerFindings');

    if (gaps.length) {
      panel.classList.add('has-gaps');
      state.textContent = 'POTENTIAL LIMITER · TEACHING HEURISTIC';
      title.textContent = gaps.length === 1 ? `留意 ${gaps[0].label} 配置` : `留意 ${gaps.length} 個可能受限面向`;
      summary.textContent = `以下資源的目前配置層級低於「${profile.name}」的定性需求輪廓。這只指出值得檢查的方向，不代表已量出真實瓶頸或效能影響。`;
      findings.innerHTML = gaps.map(resource => {
        const current = levelNames[levelFor(values[resource.key])];
        const needed = levelNames[profile.levels[resource.key]];
        const [reason, check] = profile.reasons[resource.key];
        return `<article class="planner-finding"><div class="planner-finding-head"><strong>${resource.label} · 值得檢查</strong><span class="planner-gap">配置 ${current} · 輪廓 ${needed}</span></div><p>${reason}</p><span class="planner-check"><b>可量測：</b>${check}</span></article>`;
      }).join('');
    } else {
      panel.classList.remove('has-gaps');
      state.textContent = 'NO LOWER TIER FLAGGED · TEACHING HEURISTIC';
      title.textContent = '目前沒有資源低於此情境的示意層級';
      summary.textContent = `此組配置在各資源軸上沒有低於「${profile.name}」的定性需求層級；這不代表已最佳化或實際系統沒有瓶頸。`;
      findings.innerHTML = '<article class="planner-finding"><div class="planner-finding-head"><strong>仍需用真實工作負載驗證</strong></div><p>以 profiler 或 tracing 對照等待時間、吞吐、尾延遲、記憶體使用、跨卡／節點通訊與資料 I/O。</p></article>';
    }
  }

  function renderControls() {
    const profile = profiles[selected];
    resources.forEach(resource => {
      const input = inputFor(resource.key);
      const value = Number(input.value);
      const level = levelFor(value);
      document.querySelector(`#planner-${resource.key}-value`).textContent = value;
      document.querySelector(`#planner-${resource.key}-fill`).style.width = `${value}%`;
      document.querySelector(`#planner-${resource.key}-target`).textContent = `情境需求：${levelNames[profile.levels[resource.key]]}`;
      input.setAttribute('aria-valuetext', `${value} 教學指數，配置層級${levelNames[level]}`);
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
    resources.forEach(resource => { inputFor(resource.key).value = presetPoints[profiles[selected].levels[resource.key]]; });
    renderControls();
  });

  renderScenario();
  renderControls();
})();
