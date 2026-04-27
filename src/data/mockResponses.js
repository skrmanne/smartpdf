/**
 * Mock responses for AI-powered features.
 * Keyed by citation ID or action type so the aiService can look them up.
 */

export const MOCK_PAPERS = {
  1: {
    id: '1',
    title: 'Attention Is All You Need',
    authors: ['Ashish Vaswani', 'Noam Shazeer', 'Niki Parmar', 'Jakob Uszkoreit', 'Llion Jones', 'Aidan N. Gomez', 'Lukasz Kaiser', 'Illia Polosukhin'],
    year: 2017,
    venue: 'NeurIPS 2017',
    abstract: 'The dominant sequence transduction models are based on complex recurrent or convolutional neural networks that include an encoder and a decoder. The best performing models also connect the encoder and decoder through an attention mechanism. We propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely.',
    pdfUrl: 'https://arxiv.org/pdf/1706.03762',
  },
  2: {
    id: '2',
    title: 'Deep Residual Learning for Image Recognition',
    authors: ['Kaiming He', 'Xiangyu Zhang', 'Shaoqing Ren', 'Jian Sun'],
    year: 2016,
    venue: 'CVPR 2016',
    abstract: 'Deeper neural networks are more difficult to train. We present a residual learning framework to ease the training of networks that are substantially deeper than those used previously.',
    pdfUrl: 'https://arxiv.org/pdf/1512.03385',
  },
  3: {
    id: '3',
    title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
    authors: ['Jacob Devlin', 'Ming-Wei Chang', 'Kenton Lee', 'Kristina Toutanova'],
    year: 2019,
    venue: 'NAACL 2019',
    abstract: 'We introduce a new language representation model called BERT, which stands for Bidirectional Encoder Representations from Transformers. BERT is designed to pre-train deep bidirectional representations from unlabeled text by jointly conditioning on both left and right context in all layers.',
    pdfUrl: 'https://arxiv.org/pdf/1810.04805',
  },
  4: {
    id: '4',
    title: 'ImageNet Classification with Deep Convolutional Neural Networks',
    authors: ['Alex Krizhevsky', 'Ilya Sutskever', 'Geoffrey E. Hinton'],
    year: 2012,
    venue: 'NeurIPS 2012',
    abstract: 'We trained a large, deep convolutional neural network to classify the 1.2 million high-resolution images in the ImageNet LSVRC-2010 contest into the 1000 different classes.',
    pdfUrl: 'https://papers.nips.cc/paper/4824-imagenet-classification-with-deep-convolutional-neural-networks.pdf',
  },
  5: {
    id: '5',
    title: 'Generative Adversarial Nets',
    authors: ['Ian Goodfellow', 'Jean Pouget-Abadie', 'Mehdi Mirza', 'Bing Xu', 'David Warde-Farley', 'Sherjil Ozair', 'Aaron Courville', 'Yoshua Bengio'],
    year: 2014,
    venue: 'NeurIPS 2014',
    abstract: 'We propose a new framework for estimating generative models via an adversarial process, in which we simultaneously train two models: a generative model G that captures the data distribution, and a discriminative model D that estimates the probability that a sample came from the training data rather than G.',
    pdfUrl: 'https://arxiv.org/pdf/1406.2661',
  },
};

export const MOCK_CITATION_SUMMARIES = {
  1: 'This paper introduced the Transformer architecture, which is directly relevant here because the current work builds upon the self-attention mechanism as its core building block. The authors showed that attention alone, without recurrence, can achieve state-of-the-art results in sequence modeling tasks.',
  2: 'He et al. demonstrated that residual connections enable training of very deep networks by addressing the vanishing gradient problem. This is referenced here because the current architecture adopts skip connections as a fundamental design choice for its deep feature extractor.',
  3: 'BERT established the paradigm of pre-training bidirectional language models on large corpora and fine-tuning for downstream tasks. The current work extends this approach by introducing a more efficient pre-training objective that reduces computational costs while maintaining performance.',
  4: 'This landmark paper demonstrated that deep convolutional networks could dramatically outperform traditional computer vision approaches on ImageNet. It is cited here as the foundational work that established deep learning as the dominant paradigm in visual recognition.',
  5: 'Goodfellow et al. introduced the adversarial training framework where two networks compete—a generator and a discriminator. This is relevant because the current paper adopts a similar adversarial objective for its unsupervised learning component.',
};

export const MOCK_GROUP_SUMMARIES = {
  '1,2,3': 'These three papers collectively established the modern deep learning landscape. Vaswani et al. [1] introduced pure attention-based architectures, He et al. [2] solved the depth problem with residual connections, and Devlin et al. [3] showed how pre-training on unlabeled data creates powerful general-purpose representations. Together, they form the foundation upon which the current work\'s architecture is built.',
  '1,3': 'Both papers are foundational to modern NLP: Vaswani et al. [1] created the Transformer architecture, and Devlin et al. [3] demonstrated its power for pre-training language representations. The current work synthesizes insights from both to propose a more efficient training procedure.',
  '2,4': 'These works trace the evolution of deep network training: Krizhevsky et al. [4] showed depth matters for visual recognition, and He et al. [2] solved the practical challenge of training such deep networks through residual learning. The current method builds on both insights.',
};

export const MOCK_EXPLANATIONS = {
  explain: 'This passage describes a technique where the model learns to represent input data in a lower-dimensional space while preserving the most important structural relationships. Think of it like creating a compressed summary that captures the essential patterns. The "attention weights" mentioned are essentially importance scores that tell the model which parts of the input to focus on when making each prediction.',
  simplify: 'In simple terms: the model looks at all parts of the input at once and figures out which parts are most important for the task at hand. Instead of reading word by word (like older models), it can see the whole picture simultaneously, similar to how you might scan an entire paragraph to understand its meaning rather than reading each word in isolation.',
  define: '**Self-attention**: A mechanism where each element in a sequence computes how relevant every other element is to itself.\n\n**Embedding**: A learned numerical representation of discrete inputs (like words) in a continuous vector space.\n\n**Feed-forward network**: A simple neural network layer that processes each position independently, applying the same transformation to each.',
};

export const MOCK_TLDR = {
  summary: [
    'This paper proposes a novel architecture that combines self-attention with sparse computation to achieve linear-time complexity for long sequences.',
    'Unlike prior Transformer variants that sacrifice expressiveness for efficiency, this approach maintains full attention capability through a learned routing mechanism.',
    'Experiments show 2.3x speedup over standard Transformers with no loss in accuracy across NLP and vision benchmarks.',
  ],
  whatsNew: 'Previous efficient attention methods (Linformer, Performer) approximate the full attention matrix. This work instead learns to dynamically select which attention connections matter, achieving true sparsity without approximation. The key innovation is a differentiable top-k routing layer that can be trained end-to-end.',
  limitations: 'The routing mechanism adds a small constant overhead that makes the approach less beneficial for very short sequences (< 128 tokens). The paper also only evaluates on English-language benchmarks.',
};

export const MOCK_DEEP_DIVE = {
  1: {
    keyContribution: 'Introduced the Transformer model, replacing recurrent layers entirely with multi-head self-attention. This enabled parallelization during training and set new benchmarks on machine translation tasks (WMT 2014 English-to-German and English-to-French).',
    methodology: 'The architecture uses stacked encoder-decoder blocks, each containing multi-head self-attention and position-wise feed-forward layers. Positional encodings (sinusoidal) are added to input embeddings since the model has no inherent notion of sequence order.',
    relevantFindings: 'For the current paper\'s context, the most relevant finding is that self-attention scales quadratically with sequence length (O(n²)), which is precisely the bottleneck that the current work addresses with its sparse routing mechanism.',
    sections: ['Section 3: Model Architecture', 'Section 3.2: Multi-Head Attention', 'Section 5: Training — particularly the computational cost analysis'],
  },
  3: {
    keyContribution: 'Demonstrated that bidirectional pre-training of Transformers on unlabeled text creates representations that transfer remarkably well to diverse NLP tasks with minimal task-specific architecture changes.',
    methodology: 'Uses masked language modeling (MLM) and next sentence prediction (NSP) as pre-training objectives. Fine-tuning simply adds a task-specific output layer on top of the pre-trained model.',
    relevantFindings: 'The relevant insight for this work is that BERT\'s success validated the "pre-train then fine-tune" paradigm, which the current paper adopts but modifies with a more compute-efficient pre-training objective.',
    sections: ['Section 3: Pre-training BERT', 'Section 4: Experiments — particularly the ablation study on model size'],
  },
};
