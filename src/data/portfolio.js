export const portfolioData = {
  name: 'Arindom Paul',
  monogram: 'AP',
  roles: ['Programmer', 'Graphics Designer', 'Typesetter'],
  welcomeBio:
    'This portfolio traces my growth through the <strong>Bachelor of Science in Computer Science & Engineering</strong> at <strong>American International University-Bangladesh</strong>. Alongside engineering <strong>full-stack web systems</strong> and <strong>computer vision research</strong>, I explore app development, UI/UX design, graphics design, digital drawing, and gaming.',
  location: 'Motijheel, Dhaka, Bangladesh',
  email: 'arindom793@gmail.com',
  phone: '+880 1703-079536',
  githubPrimary: {
    label: 'github.com/Arindom-Lane',
    url: 'https://github.com/Arindom-Lane',
  },
  githubArchive: {
    label: 'github.com/ArinoLane',
    url: 'https://github.com/ArinoLane',
  },
  linkedin: {
    label: 'linkedin.com/in/arindom-paul-b4b618288',
    url: 'https://linkedin.com/in/arindom-paul-b4b618288',
  },
  deviantart: {
    label: 'deviantart.com/arino99',
    url: 'https://www.deviantart.com/arino99',
  },
  youtube: {
    label: 'YouTube Channel',
    url: 'https://www.youtube.com/channel/UCdRl9Xg5R8cIFRgtZA0sXWQ',
  },
  googleSites: {
    label: 'sites.google.com/view/arindom-e-portfolio',
    url: 'https://sites.google.com/view/arindom-e-portfolio/home',
  },
  googleFormEmbed:
    'https://docs.google.com/forms/d/e/1FAIpQLSchpzcEnqFuLOKc4N37X8sC3YjtSfDWxb43OXMEcTaumWSEGA/viewform?embedded=true',
  googleFormDirect:
    'https://docs.google.com/forms/d/e/1FAIpQLSchpzcEnqFuLOKc4N37X8sC3YjtSfDWxb43OXMEcTaumWSEGA/viewform',

  tangerineBatches: [
    { name: 'Sweet Clementine', note: 'Soft sunset glow', tint: 0xfff8f0 },
    { name: 'Honey Tangerina', note: 'Warm orchard sweet', tint: 0xffeedc },
    { name: 'Sunburst Mandarin', note: 'Bright golden pulp', tint: 0xfff4df },
    { name: 'Velvet Apricot Clove', note: 'Cozy dusk tone', tint: 0xffe9d4 },
    { name: 'Late Harvest Clove', note: 'Deep amber warmth', tint: 0xffe6cc },
  ],

  education: [
    {
      school: 'American International University-Bangladesh (AIUB)',
      degree: 'B.Sc. in Computer Science and Engineering',
      metric: 'CGPA 3.83 / 4.00',
      period: 'Expected April 2027',
      place: 'Dhaka, Bangladesh',
      url: 'https://www.aiub.edu/',
      urlLabel: 'aiub.edu',
      image: '/images/edu-aiub.png',
      imageAlt: 'American International University-Bangladesh campus architecture',
    },
    {
      school: 'Rajarbagh Police Lines School and College',
      degree: 'Higher Secondary Certificate (HSC)',
      metric: 'GPA 5.00 / 5.00',
      period: '2022',
      place: 'Dhaka, Bangladesh',
      url: 'https://www.rplsc.edu.bd/#/home',
      urlLabel: 'rplsc.edu.bd',
      image: '/images/edu-rplsc.png',
      imageAlt: 'Rajarbagh Police Lines School and College campus',
    },
    {
      school: 'Ramakrishna Mission High School, Dhaka',
      degree: 'Secondary School Certificate (SSC)',
      metric: 'GPA 4.72 / 5.00',
      period: '2020',
      place: 'Dhaka, Bangladesh',
      url: null,
      urlLabel: null,
      image: null,
      imageAlt: null,
    },
    {
      school: 'Noakhali Zilla School',
      degree: 'Junior School Certificate (JSC)',
      metric: 'Completed',
      period: '2018',
      place: 'Noakhali, Bangladesh',
      url: 'http://www.nzs.edu.bd/',
      urlLabel: 'nzs.edu.bd',
      image: '/images/edu-nzs.png',
      imageAlt: 'Noakhali Zilla School building',
    },
  ],

  skills: [
    {
      group: 'Frontend & Next.js',
      items: [
        'Next.js (SSR, SSG, Dynamic Routing)',
        'React.js',
        'TypeScript',
        'JavaScript (ES6+)',
        'Tailwind CSS',
        'Zod',
        'HTML5',
        'CSS3 (CSS Grid)',
        'Axios',
      ],
    },
    {
      group: 'Backend & Databases',
      items: [
        'NestJS',
        'REST API Design & Integration',
        'TypeORM',
        'JWT & Passport',
        'RBAC',
        'PostgreSQL',
        'MySQL',
        'SQL',
        'Git & GitHub',
        'Postman',
        'Linux',
      ],
    },
    {
      group: 'AI / ML & Research',
      items: [
        'PyTorch',
        'PyTorch Geometric',
        'Qwen3-VL & LoRA Fine-Tuning',
        'Document AI / OCR',
        'GraphSAGE & GNNs',
        'SHAP & LIME',
        'SMOTE',
      ],
    },
    {
      group: 'Design & Craft',
      items: [
        'UI/UX Design',
        'Graphics Design',
        'Typesetting',
        'Digital Drawing',
        'Brand Identity & Print Banners',
      ],
    },
  ],

  projects: [
    {
      id: 'dwellix',
      title: 'Dwellix — Property Management System',
      category: 'Full-Stack Web Application',
      meta: '240+ Backend Commits',
      stack: [
        'Next.js',
        'React.js',
        'TypeScript',
        'Tailwind CSS',
        'NestJS',
        'TypeORM',
        'PostgreSQL',
        'REST API',
        'JWT',
      ],
      summary:
        'End-to-end <strong>property management platform</strong> connecting a <strong>Next.js</strong> frontend with a modular <strong>NestJS & PostgreSQL</strong> backend.',
      points: [
        'Engineered <strong>modular REST APIs</strong> for property listings, tenant/lease management, file uploads, and email notifications.',
        'Implemented <strong>JWT authentication</strong>, <strong>role-based access control (RBAC)</strong>, DTO schema validation, interceptors, and exception filters using <strong>Passport, bcrypt, and custom guards</strong>.',
        'Authored the <strong>SRS document, ER diagram, and system flowchart</strong> while collaborating across <strong>240+ backend Git commits</strong>.',
      ],
      links: [
        {
          label: 'Backend Repo',
          url: 'https://github.com/Arindom-Lane/property-management-system-Backend',
        },
        {
          label: 'Frontend Repo',
          url: 'https://github.com/Arindom-Lane/property-management-system-FrontEnd',
        },
      ],
      gallery: [],
    },
    {
      id: 'anime-catalog',
      title: 'Anime Catalog & Review Management System',
      category: 'Full-Stack Web Application',
      meta: '690+ Git Commits',
      stack: ['PHP', 'MySQL', 'HTML5', 'CSS3', 'CSS Grid'],
      summary:
        'A <strong>MyAnimeList-style catalog and review platform</strong> built in a 2-member team with <strong>public, user, and admin modules</strong>.',
      points: [
        'Backed by a <strong>normalized relational MySQL database</strong> supporting titles, member watchlists, reviews, and admin moderation.',
        'Crafted a <strong>responsive light and dark theme interface</strong> with CSS Grid and CSS variables, maintained across <strong>690+ Git commits</strong>.',
      ],
      links: [
        {
          label: 'GitHub Repo',
          url: 'https://github.com/Arindom-Lane/Anime-Review-Site',
        },
      ],
      gallery: [],
    },
    {
      id: 'open-food-facts',
      title: 'Open Food Facts API Integration Service',
      category: 'Backend Integration Service',
      meta: 'In Progress',
      stack: ['TypeScript', 'NestJS', 'REST API Integration', 'HTTP Client', 'Postman'],
      summary:
        'External <strong>REST API integration layer</strong> built in <strong>NestJS</strong> for real-time <strong>barcode lookup and product search</strong>.',
      points: [
        'Manages structured <strong>HTTP clients, custom request headers, error handling, and upstream rate limits</strong> cleanly.',
        'Every endpoint is systematically tested and verified in <strong>Postman</strong>.',
      ],
      links: [],
      gallery: [],
    },
    {
      id: 'vehicle-service',
      title: 'Vehicle Service Center Management System',
      category: 'Desktop Application',
      meta: 'C# · .NET',
      stack: ['C#', 'Object-Oriented Programming', '.NET Windows Forms'],
      summary:
        '<strong>Windows Forms desktop GUI</strong> built to manage vehicle servicing, customer accounts, and maintenance records.',
      points: [
        'Applied core <strong>OOP principles (encapsulation, inheritance, abstraction)</strong> to cleanly model vehicles, services, accounts, and workshop operations.',
      ],
      links: [
        {
          label: 'GitHub Repo',
          url: 'https://github.com/Arindom-Lane/Vechicle-Service-Center-Management-System',
        },
      ],
      gallery: [],
    },
    {
      id: 'steam-clone',
      title: 'Steam Marketplace Clone',
      category: 'Java GUI Application',
      meta: '4 Interface Screens',
      stack: ['Java', 'Java Swing GUI', 'OOP', 'Storefront & Admin Flow'],
      summary:
        'Desktop <strong>game marketplace application</strong> connecting indie & popular developers with gamers through dedicated storefront and admin flows.',
      points: [
        'Built <strong>four full desktop screens</strong> covering <strong>Storefront browsing, User Details, Sign-In authentication, and Admin Control</strong>.',
        'Enables independent creators to publish titles while players explore and acquire games comfortably in one unified interface.',
      ],
      links: [
        {
          label: 'GitHub Repo',
          url: 'https://github.com/Arindom-Lane/Steam_Market_Place',
        },
      ],
      gallery: [
        { src: '/images/steam-clone-1.png', caption: 'Storefront catalog view' },
        { src: '/images/steam-clone-2.png', caption: 'User account & library details' },
        { src: '/images/steam-clone-3.png', caption: 'Authentication & sign-in screen' },
        { src: '/images/steam-clone-4.png', caption: 'Administrator control panel' },
      ],
    },
    {
      id: 'atm-system',
      title: 'ATM Banking System',
      category: 'C++ Simulation',
      meta: 'Core Systems',
      stack: ['C++', 'Interactive State Loop', 'Transaction Ledger'],
      summary:
        'Interactive <strong>C++ Automated Teller Machine simulator</strong> running in a continuous user session loop.',
      points: [
        'Supports <strong>cash withdrawals</strong> with real-time balance deduction, <strong>peer-to-peer transfers</strong> updating sender & recipient balances, and <strong>recent transaction history</strong>.',
      ],
      links: [],
      gallery: [
        { src: '/images/atm-system.png', caption: 'ATM Banking System interface overview' },
      ],
    },
  ],

  research: [
    {
      title: 'Bangla Table Recognition with Small Vision-Language Models',
      status: 'Undergraduate Thesis · In Progress',
      stack: 'Computer Vision · Document AI / OCR · Qwen3-VL-2B · LoRA · TableFormer · PyTorch',
      metrics: [
        { value: '0.857', label: 'TEDS on real Bangla tables (vs. 0.641 PaddleOCR-VL-1.5)' },
        { value: '97.25%', label: 'Word-reader sequence accuracy (98.97% character)' },
        { value: '100', label: 'BanglaTab-Real tables with ground-truth HTML' },
      ],
      points: [
        'Building <strong>BanglaTab-Real</strong>, a benchmark of <strong>100 real-world Bangla document tables</strong> paired with verified ground-truth HTML.',
        'Fine-tuned <strong>Qwen3-VL-2B with LoRA</strong> as a Bangla word reader reaching <strong>97.25% sequence</strong> and <strong>98.97% character accuracy</strong>.',
        'Designed hybrid (<strong>TableFormer + word reader</strong>) and cell-level fusion table-to-HTML pipelines achieving <strong>0.857 TEDS</strong> on real tables.',
      ],
    },
    {
      title: 'HHO-GraphSAGE: Explainable GNN for IBD Classification Using Harris Hawks Optimization',
      status: 'Unpublished Manuscript',
      stack: 'Graph Neural Networks · PyTorch Geometric · GraphSAGE · SMOTE · SHAP & LIME',
      metrics: [
        { value: '94.50%', label: 'Test accuracy (94.46% weighted F1, 5-fold CV)' },
        { value: '0.9967', label: 'Peak ROC-AUC across 3-class IBD classification' },
        { value: '3,387', label: 'HMP2 microbiome samples across 566 species' },
      ],
      points: [
        'Built a <strong>3-class IBD pipeline</strong> on the <strong>HMP2 dataset (3,387 samples, 566 species)</strong> and benchmarked <strong>6 optimizers across 3 GNNs and 2 ML models</strong> via 5-fold CV.',
        'Validated model interpretability and statistical significance with <strong>SHAP, LIME, and McNemar’s test (p < 0.05)</strong>.',
      ],
      link: {
        label: 'HMP2 Dataset Backup Repo',
        url: 'https://github.com/Arindom-Lane/Human-Gut-Microbiome-Atlas-HMP2-Dataset',
      },
    },
  ],

  websites: [
    {
      name: 'Original Google Sites E-Portfolio',
      kind: 'Portfolio Archive',
      description: 'My earlier academic e-portfolio covering university milestones, Steam Clone gallery, and contact channels.',
      url: 'https://sites.google.com/view/arindom-e-portfolio/home',
      displayUrl: 'sites.google.com/view/arindom-e-portfolio',
    },
    {
      name: 'Dwellix Full-Stack Repositories',
      kind: 'Web Application',
      description: 'Next.js frontend and NestJS + PostgreSQL backend for property & tenant management (240+ backend commits).',
      url: 'https://github.com/Arindom-Lane/property-management-system-FrontEnd',
      displayUrl: 'github.com/Arindom-Lane/property-management-system-FrontEnd',
    },
    {
      name: 'Anime Catalog & Review Site',
      kind: 'Web Application',
      description: 'PHP and MySQL MyAnimeList-inspired catalog featuring light/dark CSS Grid themes (690+ commits).',
      url: 'https://github.com/Arindom-Lane/Anime-Review-Site',
      displayUrl: 'github.com/Arindom-Lane/Anime-Review-Site',
    },
    {
      name: 'AniTOR',
      kind: 'JavaScript App',
      description: 'Local anime streaming experiment powered by torrent playback.',
      url: 'https://github.com/Arindom-Lane/AniTOR',
      displayUrl: 'github.com/Arindom-Lane/AniTOR',
    },
    {
      name: 'Akkhor-OCR',
      kind: 'Document AI Initiative',
      description: 'Upcoming OCR initiative focused on extracting Bengali text across diverse document sources.',
      url: 'https://github.com/Arindom-Lane/Akkhor-OCR',
      displayUrl: 'github.com/Arindom-Lane/Akkhor-OCR',
    },
    {
      name: 'DeviantArt — arino99',
      kind: 'Art & Digital Drawing',
      description: 'Digital illustration, graphics studies, and visual design pieces.',
      url: 'https://www.deviantart.com/arino99',
      displayUrl: 'deviantart.com/arino99',
    },
    {
      name: 'GitHub — Arindom-Lane',
      kind: 'Primary Code Profile',
      description: 'Active repositories spanning TypeScript, Next.js, NestJS, Rust, Java, C#, and ML research.',
      url: 'https://github.com/Arindom-Lane',
      displayUrl: 'github.com/Arindom-Lane',
    },
    {
      name: 'GitHub — ArinoLane',
      kind: 'Earlier Code Archive',
      description: 'Earlier academic repositories linked from the original e-portfolio.',
      url: 'https://github.com/ArinoLane',
      displayUrl: 'github.com/ArinoLane',
    },
    {
      name: 'YouTube Channel',
      kind: 'Video & Gaming',
      description: 'Creative showcases, experiments, and gaming content.',
      url: 'https://www.youtube.com/channel/UCdRl9Xg5R8cIFRgtZA0sXWQ',
      displayUrl: 'youtube.com/channel/UCdRl9Xg5R8cIFRgtZA0sXWQ',
    },
  ],

  leadership: {
    role: 'AIUB Shomoy Club — Graphics Design Lead',
    period: '2024 – 2026',
    summary:
      'Led a <strong>4-member design team</strong> for club events and charity drives (<strong>Idea Challenge 2025</strong>, <strong>Winter Clothing Drives 2024 & 2025</strong>), delivering branding, <strong>56 banners</strong>, <strong>2 T-shirt designs</strong>, posters, and promotional assets.',
  },

  honors: [
    '<strong>Dean’s List Honors</strong> — American International University-Bangladesh (AIUB)',
    '<strong>Certificate of Appreciation</strong> — Idea Challenge 2025, AIUB Shomoy Club',
    '<strong>Project Management & Resource Management Workshop</strong> — AIUB Computer Club',
  ],
};
