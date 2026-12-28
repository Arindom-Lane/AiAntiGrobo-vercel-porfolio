export const portfolioData = {
  name: 'Arindom Paul',
  location: 'Motijheel, Dhaka, Bangladesh',
  email: 'arindom793@gmail.com',
  phone: '+880 1703-079536',
  github: 'https://github.com/Arindom-Lane',
  githubLabel: 'github.com/Arindom-Lane',
  linkedin: 'https://linkedin.com/in/arindom-paul-b4b618288',
  linkedinLabel: 'linkedin.com/in/arindom-paul-b4b618288',

  spillWords: [
    'AI ASSISTED',
    'NOT GENERATED',
    'NESTJS',
    'TYPESCRIPT',
    'PYTORCH',
    'QWEN3-VL',
    'LORA',
    'GRAPHSAGE',
    '0.857 TEDS',
    '94.50% ACC',
    'POSTGRESQL',
    'DWELLIX',
    'RBAC // JWT',
    'BANGLATAB',
    'SHAP & LIME',
    'NEXT.JS',
    'TYPEORM',
    '240+ COMMITS',
    '690+ COMMITS',
    'CRAFT',
    'SYSTEMS',
    'HUMAN + AI',
  ],

  education: [
    {
      school: 'American International University-Bangladesh (AIUB)',
      degree: 'B.Sc. in Computer Science and Engineering · CGPA 3.83 / 4.00',
      period: 'Expected April 2027',
      place: 'Dhaka, Bangladesh',
    },
    {
      school: 'Rajarbagh Police Lines School and College',
      degree: 'HSC · GPA 5.00 / 5.00',
      period: '2022',
      place: 'Dhaka',
    },
    {
      school: 'Ramakrishna Mission High School, Dhaka',
      degree: 'SSC · GPA 4.72 / 5.00',
      period: '2020',
      place: 'Dhaka',
    },
  ],

  skills: [
    {
      group: 'Languages',
      items: 'TypeScript, JavaScript, PHP, SQL, HTML5, CSS3',
    },
    {
      group: 'Web & Backend',
      items: 'NestJS, Node.js, REST APIs, TypeORM, JWT, Passport, RBAC, React, Next.js, Tailwind CSS, PostgreSQL, MySQL',
    },
    {
      group: 'AI / ML',
      items: 'PyTorch, PyTorch Geometric, Vision-Language Models (Qwen3-VL), LoRA Fine-Tuning, Graph Neural Networks',
    },
    {
      group: 'Tools & Systems',
      items: 'Git, GitHub, Docker, Postman, Linux, TCP/IP, DNS, DHCP, VLAN, Cisco Packet Tracer, Photoshop, Illustrator',
    },
  ],

  projects: [
    {
      id: '01',
      title: 'Dwellix — Property Management System',
      meta: 'Full-Stack · 240+ Backend Commits',
      stack: 'NestJS · TypeScript · TypeORM · PostgreSQL · JWT · Passport · bcrypt · Next.js',
      points: [
        'Engineered modular NestJS REST APIs for property listings, tenant/lease management, file uploads, and email notifications using TypeORM, DTO validation, interceptors, and exception filters.',
        'Implemented JWT authentication and role-based access control (RBAC) with Passport, bcrypt hashing, and custom NestJS guards; authored SRS, ER diagram, and system flowchart.',
      ],
    },
    {
      id: '02',
      title: 'Open Food Facts API Integration Service',
      meta: 'In Progress',
      stack: 'NestJS · TypeScript · REST API · HTTP Client · Postman',
      points: [
        'Building an external REST API integration layer in NestJS for barcode lookup and product search with HTTP client handling, custom headers, error handling, and rate limits tested in Postman.',
      ],
    },
    {
      id: '03',
      title: 'Anime Catalog & Review Management System',
      meta: 'Full-Stack · 690+ Git Commits',
      stack: 'PHP · MySQL · HTML · CSS · CSS Grid',
      points: [
        'Built a MyAnimeList-style platform in a 2-member team featuring public, user, and admin modules backed by a normalized relational MySQL database and responsive light/dark CSS Grid UI.',
      ],
    },
    {
      id: '04',
      title: 'Vehicle Service Center Management System',
      meta: 'Desktop Application',
      stack: 'C# · .NET Windows Forms · OOP',
      points: [
        'Developed a Windows Forms GUI application modeling vehicles, customer accounts, servicing workflows, and maintenance records using core OOP principles.',
      ],
    },
  ],

  research: [
    {
      id: 'R1',
      title: 'Bangla Table Recognition with Small Vision-Language Models',
      status: 'Undergraduate Thesis · In Progress',
      stack: 'Computer Vision · Document AI · Qwen3-VL-2B · LoRA · TableFormer · PyTorch',
      points: [
        'Building BanglaTab-Real, a benchmark of 100 real Bangla tables with ground-truth HTML for structure and cell text.',
        'Fine-tuned Qwen3-VL-2B with LoRA as a Bangla word reader reaching 97.25% sequence and 98.97% character accuracy.',
        'Designed a cell-level hybrid fusion pipeline (TableFormer + word reader) achieving 0.857 TEDS on real tables vs. 0.641 for PaddleOCR-VL-1.5.',
      ],
    },
    {
      id: 'R2',
      title: 'HHO-GraphSAGE: Explainable GNN for IBD Classification',
      status: 'Unpublished Manuscript',
      stack: 'PyTorch Geometric · GraphSAGE · Harris Hawks Optimization · SMOTE · SHAP & LIME',
      points: [
        'Built a 3-class IBD (CD, UC, Healthy) pipeline on HMP2 (3,387 samples, 566 species) using CLR transformation, RF top-80 selection, participant-level splitting, SMOTE, and k-NN graphs (k = 5).',
        'Benchmarked 6 optimizers across 3 GNNs and 2 ML models via 5-fold CV, reaching 94.50% test accuracy, 94.46% weighted F1 (AUC up to 0.9967), validated with SHAP, LIME, and McNemar’s test (p < 0.05).',
      ],
    },
  ],

  leadership: {
    role: 'AIUB Shomoy Club — Graphics Design Lead',
    period: '2024 – 2026',
    summary:
      'Led a 4-member design team for club events and charity drives (Idea Challenge 2025, Winter Clothing Drives 2024 & 2025), delivering branding, 56 banners, 2 T-shirt designs, posters, and promotional assets.',
  },

  honors: [
    'Dean’s List Honors — American International University-Bangladesh (AIUB)',
    'Certificate of Appreciation — Idea Challenge 2025, AIUB Shomoy Club',
    'Project Management & Resource Management Workshop — AIUB Computer Club',
  ],
};
