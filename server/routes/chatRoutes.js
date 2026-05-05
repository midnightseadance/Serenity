const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
const sessionState = new Map();

function containsAny(text, terms) {
  const lower = String(text || "").toLowerCase();
  return terms.some((term) => lower.includes(term));
}

function detectIntent(message) {
  if (
    containsAny(message, [
      "anxious",
      "anxiety",
      "panic",
      "overwhelm",
      "stressed",
      "stress",
    ])
  ) {
    return "anxiety";
  }
  if (containsAny(message, ["sad", "down", "low", "hopeless", "empty"])) {
    return "low_mood";
  }
  if (containsAny(message, ["angry", "frustrated", "irritated"])) {
    return "anger";
  }
  if (
    containsAny(message, ["sleep", "insomnia", "can't sleep", "tired", "restless"])
  ) {
    return "sleep";
  }
  if (containsAny(message, ["worthless", "failure", "not good enough"])) {
    return "self_criticism";
  }
  return "general";
}

function chooseTemplate(templates, lastIndex) {
  if (!Array.isArray(templates) || templates.length === 0) {
    return { text: "", index: 0 };
  }
  let index = Math.floor(Math.random() * templates.length);
  if (templates.length > 1 && index === lastIndex) {
    index = (index + 1) % templates.length;
  }
  return { text: templates[index], index };
}

function getCbtResponse(message, userId) {
  const crisisTerms = [
    "suicide",
    "kill myself",
    "end my life",
    "self harm",
    "hurt myself",
  ];
  if (containsAny(message, crisisTerms)) {
    return {
      type: "crisis",
      reply:
        "I am really glad you shared this. I cannot provide emergency help, but you deserve immediate support. If you are in the U.S., call or text 988 now. If there is immediate danger, call 911. If outside the U.S., contact your local emergency line now.",
      suggestions: [
        "Take one slow breath in for 4, out for 6.",
        "Move to a safer place and remove anything that could hurt you.",
        "Contact a trusted person and tell them you need support right now.",
      ],
    };
  }

  const intent = detectIntent(message);
  const state = sessionState.get(String(userId)) || {
    lastIntent: null,
    lastTemplateIndex: -1,
    stage: 0,
  };

  const templatesByIntent = {
    anxiety: [
      "You are not alone in this. Let us break it down: what thought is making your body feel most on edge right now?",
      "I hear the anxiety. Let us test the thought, not fight it. What is the prediction your mind is making?",
      "Let us reduce intensity first. On a 0-10 scale, where is your anxiety now, and what shifted it up today?",
    ],
    low_mood: [
      "Thanks for saying that clearly. What is the main thought behind this low mood right now?",
      "That sounds heavy. Can we separate facts from interpretations in what happened today?",
      "Let us use a small CBT step: what would be a kinder, still realistic way to phrase that thought?",
    ],
    anger: [
      "That frustration makes sense. What was the trigger, and what meaning did your mind attach to it?",
      "Before reacting, let us pause: what outcome do you want in 24 hours from this situation?",
      "Let us map this quickly: trigger -> thought -> urge. Which part feels strongest now?",
    ],
    sleep: [
      "Sleep issues can amplify everything. What thought loop keeps repeating when you try to rest?",
      "Let us identify one sleep blocker tonight: body tension, racing thoughts, or screen time?",
      "For tonight, what is one realistic wind-down action you can commit to in the next hour?",
    ],
    self_criticism: [
      "That self-judgment sounds painful. What evidence supports it, and what evidence does not?",
      "Let us challenge the inner critic: if a friend said this about themselves, what would you tell them?",
      "Can we rewrite that thought in a balanced form that is fair and specific?",
    ],
    general: [
      "I can help you reflect and calm your system. What is the hardest part right now: thoughts, emotions, body sensations, or the situation?",
      "Thanks for sharing. Would you like to focus first on immediate calming or understanding the thought pattern?",
      "Let us make this concrete. What happened, what did you think, and how intense was the feeling (0-10)?",
    ],
  };

  const suggestionsByIntent = {
    anxiety: [
      "5-4-3-2-1 grounding for 2 minutes.",
      "Write one feared thought and one balanced alternative.",
      "Exhale longer than inhale for 10 breaths.",
    ],
    low_mood: [
      "Do one 5-minute action (walk, water, shower, sunlight).",
      "Name one fact that supports hope, even if small.",
      "Replace absolute words like 'always'/'never' with specifics.",
    ],
    anger: [
      "Take a 90-second pause before replying.",
      "State the need without blame: 'I feel __ and need __.'",
      "Choose one action that supports your long-term goal.",
    ],
    sleep: [
      "No phone for 20 minutes before bed.",
      "Brain-dump thoughts on paper for 3 minutes.",
      "Progressive muscle relaxation from shoulders to feet.",
    ],
    self_criticism: [
      "Write the thought, then write a fair rebuttal.",
      "Rate how much you believe the thought (0-100).",
      "Ask: is this a fact, a fear, or a habit?",
    ],
    general: [
      "Rate your mood 0-10 right now.",
      "Name one small next action for the next 10 minutes.",
      "Capture one thought and one alternative thought.",
    ],
  };

  const templates = templatesByIntent[intent] || templatesByIntent.general;
  const isSameIntent = state.lastIntent === intent;
  const nextStage = isSameIntent ? (state.stage + 1) % 2 : 0;

  const chosen = chooseTemplate(templates, isSameIntent ? state.lastTemplateIndex : -1);
  const safeSnippet = String(message).trim().slice(0, 120);
  let reply = chosen.text;
  let suggestions = suggestionsByIntent[intent] || suggestionsByIntent.general;

  // Stage 0: reflect + ask focused question. Stage 1: structured next step.
  if (nextStage === 1) {
    if (intent === "anxiety") {
      reply =
        `You said: "${safeSnippet}". Let us test the thought quickly. ` +
        "What is the worst outcome your mind predicts, and what is the most realistic outcome?";
      suggestions = [
        "Write: prediction vs realistic outcome.",
        "Rate anxiety now (0-10).",
        "Take 6 slow breaths and re-rate.",
      ];
    } else if (intent === "low_mood") {
      reply =
        `I hear this: "${safeSnippet}". Let us avoid all-or-nothing thinking. ` +
        "What is one small piece of evidence that this situation can improve?";
      suggestions = [
        "Name one tiny action for the next 10 minutes.",
        "Replace 'always/never' with specifics.",
        "Write one balanced sentence.",
      ];
    } else if (intent === "anger") {
      reply =
        `You described: "${safeSnippet}". Before acting, choose the outcome you want by tomorrow. ` +
        "What response supports that outcome best?";
      suggestions = [
        "Pause 90 seconds before replying.",
        "Use: 'I feel __ and need __'.",
        "Pick one controllable next step.",
      ];
    } else if (intent === "sleep") {
      reply =
        `You mentioned: "${safeSnippet}". Let us set a single practical sleep step for tonight. ` +
        "Which is most realistic: reduce screen time, breathing, or a brain-dump note?";
      suggestions = [
        "No phone 20 minutes before bed.",
        "3-minute thought dump on paper.",
        "Progressive muscle relaxation.",
      ];
    } else if (intent === "self_criticism") {
      reply =
        `You said: "${safeSnippet}". Let us challenge the critic with evidence. ` +
        "What would be a fairer sentence that is true but less harsh?";
      suggestions = [
        "Write critic thought and rebuttal.",
        "Rate belief 0-100 before and after.",
        "Use specific facts only.",
      ];
    } else {
      reply =
        `I understand: "${safeSnippet}". Let us make this actionable. ` +
        "What single outcome do you want from this conversation in the next 5 minutes?";
      suggestions = [
        "Define one immediate goal.",
        "Name one feeling and one thought.",
        "Pick one short calming exercise.",
      ];
    }
  }

  sessionState.set(String(userId), {
    lastIntent: intent,
    lastTemplateIndex: chosen.index,
    stage: nextStage,
  });

  return { type: `cbt_${intent}`, reply, suggestions };
}

// Protected by default to keep conversation tied to a user session.
router.post("/respond", authMiddleware, async (req, res) => {
  const { message } = req.body || {};
  if (!message || typeof message !== "string") {
    return res.status(400).json({ message: "Invalid message" });
  }

  const response = getCbtResponse(message, req.user.id);
  return res.json({
    ...response,
    safety:
      "Supportive guidance only. This does not provide diagnosis, treatment, or emergency care.",
  });
});

module.exports = router;
