// Saathi frontend.
// Flow (from the handoff): S1 welcome, S2 consent, S3 about you, S4 topic,
// S5 persona, then the talk loop: S6 check in, S7 record, S8 transcript,
// S9 reflect ("Did I get that right?"), S10 explore, S11 offer, S12 support
// (two tools, pick one), S13 close (summary + feelings strip + small step).
// Every screen shows the "AI companion, not a doctor" banner and Urgent Help.

(() => {
  "use strict";
  const jsWarning = document.getElementById("jsWarning");
  if (jsWarning) jsWarning.remove();

  const E = window.SaathiEngine;
  const NB = E.NB;

  // =====================================================================
  // UI text
  // =====================================================================
  const T = {
    hi: {
      aiCompanion: "AI साथी",
      back: "वापस",
      aboutSub: "ताकि आपका साथी आपसे सही तरह बात कर सके।",
      genderHelp: "आपका साथी आपके जेंडर से मेल खाएगा।",
      adultLabel: "मेरी उम्र 18 साल या उससे ज़्यादा है",
      needGender: "कृपया एक विकल्प चुनिए।",
      changeLater: "बाद में कभी भी बदल सकते हैं",
      startWith: "{name} से बात शुरू करें",
      messageLabel: "संदेश",
      backToChat: "← बातचीत पर वापस",
      settings: "सेटिंग्स",
      voiceLabel: "साथी की आवाज़",
      languageLabel: "भाषा",
      textSize: "अक्षरों का आकार",
      sizes: [["s", "छोटा"], ["m", "सामान्य"], ["l", "बड़ा"]],
      sizePreview: "नमस्ते, मैं आपकी साथी हूँ। आज मन कैसा है?",
      moods3: [[1, "बहुत भारी"], [2, "ठीक नहीं"], [4, "ठीक हूँ"]],
      moodsEnd: [[1, "अब भी भारी"], [3, "थोड़ा हल्का"], [5, "काफ़ी बेहतर"]],
      banner: "AI साथी, डॉक्टर या मनोवैज्ञानिक नहीं। संकट में 14416 या 112 पर कॉल करें।",
      urgent: "तुरंत मदद",
      consentTitle: "आपकी बातें निजी हैं",
      consent1: "Saathi एक AI साथी है, डॉक्टर या मनोवैज्ञानिक नहीं। यह कोई बीमारी नहीं बताता और दवा की सलाह नहीं देता।",
      consent2: "इस प्रोटोटाइप में आपकी प्रोफ़ाइल और बातचीत सिर्फ़ इसी डिवाइस पर सेव होती है।",
      consent3: "जवाब बनाने के लिए आपके शब्द Google Gemini को, और आवाज़ को टेक्स्ट में बदलने के लिए Sarvam को भेजे जाते हैं। कोई लॉगिन या नाम नहीं माँगा जाता।",
      consent4: "आप कभी भी 'मेरा डेटा मिटाएँ' दबाकर सब कुछ मिटा सकते हैं।",
      consentSafety: "Saathi आपातकालीन सेवा नहीं है। ख़तरे में हों तो टेली-मानस 14416 या 112 पर कॉल करें।",
      continue: "आगे बढ़ें",
      aboutTitle: "अपने बारे में बताइए",
      nameLabel: "आपका नाम (चाहें तो)",
      ageLabel: "उम्र",
      genderLabel: "आप हैं",
      rememberTitle: "मेरी जानकारी इसी डिवाइस पर सेव करें (कोई अकाउंट या लॉगिन नहीं चाहिए)",
      rememberSub: "बॉक्स पर टिक न हो, तो आपकी जानकारी सेव नहीं होगी।",
      confirm: "पक्का करें",
      needAge: "कृपया अपनी उम्र चुनिए।",
      u18Title: "अभी Saathi सिर्फ़ 18 साल से ऊपर के लोगों के लिए है",
      u18Text: "आप जो महसूस कर रहे हैं, वह मायने रखता है। किसी प्रशिक्षित काउंसलर से मुफ़्त बात करने के लिए टेली-मानस को कॉल कीजिए।",
      teleManas: "टेली-मानस (मुफ़्त, 24x7)",
      u18Also: "आप किसी भरोसेमंद बड़े, जैसे माता पिता या टीचर से भी बात कर सकते हैं।",
      welcomeIndia: "भारत के लिए बना, आपकी अपनी भाषा में।",
      companionLabel: "आप किससे बात करना पसंद करेंगे?",
      topicMulti: "एक या ज़्यादा चुनिए, फिर आगे बढ़ें।",
      needTopic: "कम से कम एक विषय चुनिए।",
      autoPicked: (name, focus) => `आपके लिए चुना गया साथी: ${name} (${focus})। बदलना हो तो ऊपर नाम दबाएँ।`,
      topicTitle: "आज मन में क्या है?",
      topicSub: "एक चुनिए। बाद में आप कुछ भी कह सकते हैं।",
      personaTitle: "अपना साथी चुनिए",
      personaSub: "दोनों अच्छे से सुनते हैं, बस बात करने का अंदाज़ अलग है। बाद में कभी भी बदल सकते हैं।",
      voiceFemale: "महिला",
      voiceMale: "पुरुष",
      seeAll: "सभी 5 साथी देखें",
      suggested: "आपके लिए सुझाया",
      notPsych: "AI साथी, मनोवैज्ञानिक नहीं",
      hearVoice: "आवाज़ सुनें",
      choose: "चुनें",
      listening: "रिकॉर्ड हो रहा है",
      holdToTalk: "बोलने के लिए माइक दबाएँ",
      pauseRec: "रोकें",
      sendRec: "भेजें",
      resumeRec: "फिर बोलें",
      pausedRec: "रुका हुआ। फिर बोलें, या भेजें दबाएँ",
      swipeCancel: "← रद्द करने के लिए बाईं ओर खिसकाएँ",
      releaseCancel: "छोड़ दीजिए, रिकॉर्डिंग रद्द हो जाएगी",
      tenLeft: "10 सेकंड बाकी",
      cancelled: "रिकॉर्डिंग रद्द",
      tapShort: "बहुत छोटा था। माइक दबाइए, बोलिए, फिर भेजने के लिए दोबारा दबाइए",
      tapToSend: "बोलिए, फिर भेजें दबाएँ",
      micReady: "माइक तैयार है। अब माइक दबाएँ और बोलें।",
      cancelRec: "रद्द करें",
      whisper: "धीरे बोल सकते हैं, बस डिवाइस थोड़ा पास रखिए।",
      noisy: "यहाँ शोर है। डिवाइस पास लाकर फिर से कोशिश करें।",
      notHeard: "मैं ठीक से सुन नहीं {paya}। फिर से बोलिए, या लिखकर बताइए।",
      silence: "कोई बात नहीं, मैं यहीं हूँ। जब मन करे तब बोलिए।",
      micQuiet: "मुझे आवाज़ सुनाई नहीं दी। माइक की अनुमति दी है? चाहें तो लिखकर भी बता सकते हैं।",
      breatheTogether: "साथ में साँस लें",
      typeEasier: "शायद अभी लिखना आसान रहे। नीचे लिखिए।",
      retry: "फिर से बोलें",
      typeInstead: "लिखें",
      useAnyway: "यही भेजें",
      sendAgain: "फिर से भेजें",
      netFail: "नेटवर्क नहीं मिला। आपकी रिकॉर्डिंग सुरक्षित है।",
      micDenied: "माइक उपलब्ध नहीं है। ब्राउज़र में माइक की अनुमति दें, या लिखकर बात करें।",
      otherLang: "क्या हम हिंदी या हिंग्लिश में बात करें?",
      thinking: "{name} सोच {raha} है",
      transcribing: "आपकी बात लिखी जा रही है",
      resumeAsk: "फिर से स्वागत है। क्या हम पिछली बातचीत से आगे बढ़ें, या नए सिरे से शुरू करें?",
      resumeYes: "पिछली बात से आगे",
      resumeNo: "नए सिरे से",
      resumeHello: "ठीक है, वहीं से आगे बढ़ते हैं। तब से अब तक कैसा रहा?",
      earlier: "पिछली बार",
      stillTranscribing: "बस एक पल, आपकी बात लिखी जा रही है",
      remindTomorrow: "कल याद दिलाएँ",
      notNow: "अभी नहीं",
      calTitle: "Saathi से बात करें",
      calOpened: "कैलेंडर खुल रहा है। सेव करना न भूलें।",
      calSaved: "फ़ाइल डाउनलोड हुई। उसे खोलकर अपने कैलेंडर में जोड़िए।",
      googleCal: "Google Calendar",
      otherCal: "Outlook या कोई और कैलेंडर",
      exercises: "अभ्यास",
      exercisesSub: "जब मन करे, कोई भी अभ्यास चुनिए। हर एक बस कुछ मिनट का है।",
      faqs: "आम सवाल",
      allExercises: "सभी अभ्यास",
      myExercises: "मेरे अभ्यास",
      newChatStarted: "नई बातचीत शुरू हुई",
      thinkThrough: "किसी फ़ैसले पर सोचना है?",
      thinkNow: "हाँ, सोचकर देखें",
      stillThinking: "बस एक पल, {name} आपकी बात ध्यान से समझ {raha} है",
      fixIt: "ठीक करें",
      save: "सेव करें",
      yes: "हाँ, सही",
      notQuite: "पूरा नहीं",
      tryExercise: "अभ्यास करें",
      keepTalking: "और बात करें",
      stopToday: "आज के लिए इतना",
      anotherExercise: "एक और अभ्यास",
      addWorry: "अपनी कोई और चिंता जोड़ें",
      add: "जोड़ें",
      changeCompanion: "साथी बदलें",
      yourCompanion: "आपका साथी",
      holdToDictate: "बोलने के लिए दबाएँ",
      saidIt: "शाबाश! आपने अपनी बात कह दी:",
      sayAgain: "फिर से बोलें",
      start: "शुरू करें",
      skip: "छोड़ें",
      skipBoth: "अभी नहीं",
      minutes: (m) => (m < 1 ? `${Math.round(m * 60)} सेकंड` : `${m} मिनट`),
      next: "आगे",
      pause: "रुकें",
      resume: "जारी रखें",
      tapEach: "हर चीज़ नोटिस करते हुए एक गोला दबाइए",
      cloudPlaceholder: "एक ख़याल, एक दो शब्दों में",
      letFloat: "बादल को जाने दें",
      shrinkPlaceholder: "चिंता, कुछ शब्दों में",
      shrinkIt: "छोटा करें",
      shrinkSteps: ["धीरे से साँस अंदर लीजिए…", "साँस छोड़िए, और इसे छोटा होते देखिए।", "अंदर… और बाहर। यह छोटी हो रही है।", "फिर से। अंदर… और बाहर। और छोटी।", "इसके चारों ओर की खाली जगह देखिए।", "अब यह बहुत छोटी है। आप इससे कहीं बड़े हैं।"],
      shrinkAnother: "एक और चिंता छोटी करें",
      shrinkAfter: "यह अब भी है, पर पूरी स्क्रीन पर नहीं छाई।",
      shrunk: (n) => `${n} चिंता छोटी की`,
      playSound: "आवाज़ चलाएँ",
      noSound: "इस ब्राउज़र में आवाज़ नहीं चल पाई।",
      cloudsLet: (n) => `${n} ख़याल जाने दिए`,
      tapExample: "शुरू करने के लिए दबाइए:",
      done: "हो गया",
      close: "बंद करें",
      breatheIn: "साँस अंदर",
      holdBreath: "रोकें",
      breatheOut: "धीरे बाहर",
      round: (a, b) => `चक्र ${a} / ${b}`,
      writeHere: "यहाँ लिखें या बोलकर लिखें (सिर्फ़ इस डिवाइस पर रहेगा)",
      exercise: "अभ्यास",
      rightNow: "अभी करें",
      forTomorrow: "कल के लिए",
      tomorrowTitle: "कल का एक छोटा कदम",
      why: "यह क्यों मदद करता है:",
      addStep: "कल के लिए जोड़ें",
      added: "जोड़ दिया ✓",
      newChat: "नई बातचीत",
      stepsTitle: "छोटे कदम",
      stepsSub: "हर दिन एक छोटा कदम",
      stepsEmpty: "बातचीत के आख़िर में सुझाए गए कदम यहाँ आएँगे।",
      remind: "1 घंटे में याद दिलाएँ",
      remindDemo: "1 मिनट में (डेमो)",
      reminderSet: "रिमाइंडर सेट ✓",
      remove: "हटाएँ",
      reminderToast: (t) => `याद दिलाना: "${t}"`,
      streak: (n) => `${n} दिन लगातार`,
      celebrate: "शाबाश! छोटे कदम ही बड़ा फ़र्क लाते हैं।",
      deleteData: "मेरा डेटा मिटाएँ",
      deleteSure: "पक्का? सब कुछ मिट जाएगा। फिर से दबाएँ।",
      tabTalk: "बात करें",
      tabSteps: "छोटे कदम",
      urgentTitle: "आप अकेले नहीं हैं",
      urgentText: "अभी किसी प्रशिक्षित इंसान से बात कीजिए। कॉल मुफ़्त है।",
      emergency: "आपातकाल",
      trustSomeone: "किसी भरोसेमंद इंसान को संदेश भेजिए: \"क्या तुम अभी मेरे पास आ सकते हो?\"",
      urgentBack: "वापस बातचीत पर",
      safeYes: "हाँ",
      safeNo: "नहीं",
      safeUnsure: "पता नहीं",
      moods: ["बहुत बुरा", "ठीक नहीं", "ठीक ठाक", "अच्छा", "बहुत अच्छा"],
      feelOk: "यही सही है",
      feelHint: "सरकाकर या छूकर चुनें",
      demoMode: "डेमो मोड: AI key सेट नहीं है, इसलिए Saathi बने बनाए जवाब इस्तेमाल कर रही है।",
      previewMic: "इस प्रीव्यू में माइक नहीं चलता। लिखकर बात करें, या ऐप को Chrome में खोलें।",
      chromeTip: "इस ब्राउज़र में आवाज़ पहचान नहीं चलती। Chrome में खोलें, या यहाँ लिखकर बात करें।",
      langBtn: "English",
      voiceSpeed: "आवाज़ की रफ़्तार",
      sessionSaved: "बातचीत सेव हो गई",
      ages: [["u18", "18 से कम"], ["18-24", "18 से 24"], ["25-34", "25 से 34"], ["35-49", "35 से 49"], ["50+", "50+"]],
      genders: [["man", "पुरुष"], ["woman", "महिला"], ["neutral", "नहीं बताना"]],
    },
    en: {
      aiCompanion: "AI companion",
      back: "Back",
      aboutSub: "So your companion can talk with you the right way.",
      genderHelp: "Your companion will match your gender.",
      adultLabel: "I am 18 or older",
      needGender: "Please choose one option.",
      changeLater: "You can change this any time",
      startWith: "Start talking with {name}",
      messageLabel: "Message",
      backToChat: "← Back to chat",
      settings: "Settings",
      voiceLabel: "Companion's voice",
      languageLabel: "Language",
      textSize: "Text size",
      sizes: [["s", "Small"], ["m", "Normal"], ["l", "Large"]],
      sizePreview: "Hello, I'm your companion. How are you feeling today?",
      moods3: [[1, "Very heavy"], [2, "Not good"], [4, "I'm okay"]],
      moodsEnd: [[1, "Still heavy"], [3, "A bit lighter"], [5, "Much better"]],
      banner: "AI companion, not a doctor or psychologist. In a crisis call 14416 or 112.",
      urgent: "Urgent help",
      consentTitle: "Your conversations are private",
      consent1: "Saathi is an AI companion, not a doctor or psychologist. It doesn't diagnose or advise on medicine.",
      consent2: "In this prototype, your profile and conversations are saved only on this device.",
      consent3: "To create replies, your words are sent to Google Gemini, and your voice to Sarvam to turn it into text. No login or name is asked for.",
      consent4: "You can erase everything any time with 'Delete my data'.",
      consentSafety: "Saathi is not an emergency service. If you are in danger, call Tele-MANAS 14416 or 112.",
      continue: "Continue",
      aboutTitle: "Tell me a little about you",
      nameLabel: "Your name (optional)",
      ageLabel: "Age",
      genderLabel: "You are",
      rememberTitle: "Save my information on this device (no account or login needed)",
      rememberSub: "Your information will not be saved if this box is not ticked.",
      confirm: "Confirm",
      needAge: "Please choose your age.",
      u18Title: "Saathi is for adults (18+) for now",
      u18Text: "What you feel matters. Call Tele-MANAS to talk to a trained counsellor for free.",
      teleManas: "Tele-MANAS (free, 24x7)",
      u18Also: "You can also talk to a trusted adult, like a parent or teacher.",
      welcomeIndia: "Made for India, in your own language.",
      companionLabel: "Who would you prefer to talk to?",
      topicMulti: "Pick one or more, then continue.",
      needTopic: "Pick at least one topic.",
      autoPicked: (name, focus) => `Your companion: ${name} (${focus}). To change, tap the name at the top.`,
      topicTitle: "What's on your mind?",
      topicSub: "Pick one. You can talk about anything later.",
      personaTitle: "Choose a companion",
      personaSub: "Both listen well, they just talk a little differently. You can change this any time.",
      voiceFemale: "Female",
      voiceMale: "Male",
      seeAll: "See all 5 companions",
      suggested: "Suggested for you",
      notPsych: "AI companion, not a psychologist",
      hearVoice: "Hear voice",
      choose: "Choose",
      listening: "Listening",
      holdToTalk: "Tap the mic to talk",
      pauseRec: "Pause",
      sendRec: "Send",
      resumeRec: "Resume",
      pausedRec: "Paused. Resume, or tap Send",
      swipeCancel: "← Swipe left to cancel",
      releaseCancel: "Release to cancel",
      tenLeft: "10 seconds left",
      cancelled: "Recording cancelled",
      tapShort: "Too short. Tap the mic, speak, then tap again to send",
      tapToSend: "Speak, then tap Send",
      micReady: "Mic is ready. Now tap the mic and speak.",
      cancelRec: "Cancel",
      whisper: "Speak softly, just hold the device closer.",
      noisy: "It's noisy. Bring the device closer and try again.",
      notHeard: "I couldn't quite hear that. Try again, or type it.",
      silence: "That's okay, I'm right here. Speak whenever you're ready.",
      micQuiet: "I couldn't hear anything. Is the microphone allowed? You can also type if that's easier.",
      breatheTogether: "Breathe together",
      typeEasier: "Typing might be easier right now. Type below.",
      retry: "Try again",
      typeInstead: "Type",
      useAnyway: "Use this",
      sendAgain: "Send again",
      netFail: "No network. Your recording is safe.",
      micDenied: "Microphone is not available. Allow mic access in your browser, or type instead.",
      otherLang: "Shall we continue in Hindi or Hinglish?",
      thinking: "{name} is thinking",
      transcribing: "Transcribing your message",
      resumeAsk: "Welcome back. Shall we continue from our last conversation, or start afresh?",
      resumeYes: "Continue from last time",
      resumeNo: "Start afresh",
      resumeHello: "Okay, let's pick up where we left off. How have things been since then?",
      earlier: "Last time",
      stillTranscribing: "Almost there, still transcribing",
      remindTomorrow: "Remind me tomorrow",
      notNow: "Not now",
      calTitle: "Check in with Saathi",
      calOpened: "Opening your calendar. Remember to save it.",
      calSaved: "Calendar file downloaded. Open it to add the reminder.",
      googleCal: "Google Calendar",
      otherCal: "Outlook or other calendar",
      exercises: "Exercises",
      exercisesSub: "Pick any exercise, any time. Each takes just a few minutes.",
      faqs: "FAQs",
      allExercises: "All exercises",
      myExercises: "My exercises",
      newChatStarted: "New conversation started",
      thinkThrough: "Facing a decision? Think it through",
      thinkNow: "Yes, let's think it through",
      stillThinking: "Just a moment, {name} is taking your words in",
      fixIt: "Fix it",
      save: "Save",
      yes: "Yes",
      notQuite: "Not quite",
      tryExercise: "Try an exercise",
      keepTalking: "Keep talking",
      stopToday: "Stop here for today",
      anotherExercise: "Another exercise",
      addWorry: "Add another worry of your own",
      add: "Add",
      changeCompanion: "Change companion",
      yourCompanion: "Your companion",
      holdToDictate: "Tap to speak",
      saidIt: "Well done! You said it:",
      sayAgain: "Say it again",
      start: "Start",
      skip: "Skip",
      skipBoth: "Not now",
      minutes: (m) => (m < 1 ? `${Math.round(m * 60)} sec` : `${m} min`),
      next: "Next",
      pause: "Pause",
      resume: "Resume",
      tapEach: "Tap a circle as you notice each one",
      cloudPlaceholder: "A thought, in a word or two",
      letFloat: "Let it float",
      shrinkPlaceholder: "The worry, in a few words",
      shrinkIt: "Shrink it",
      shrinkSteps: ["Breathe in slowly…", "Breathe out, and watch it get smaller.", "In… and out. It's shrinking.", "Again. In… and out. Smaller still.", "Notice the space around it.", "It's tiny now. You're much bigger than it."],
      shrinkAnother: "Shrink another worry",
      shrinkAfter: "It's still there, but it doesn't fill the screen any more.",
      shrunk: (n) => `${n} ${n === 1 ? "worry" : "worries"} shrunk`,
      playSound: "Play the sound",
      noSound: "Sound couldn't play in this browser.",
      cloudsLet: (n) => `${n} thoughts let go`,
      tapExample: "Tap to start with:",
      done: "Done",
      close: "Close",
      breatheIn: "Breathe in",
      holdBreath: "Hold",
      breatheOut: "Breathe out slowly",
      round: (a, b) => `Round ${a} / ${b}`,
      writeHere: "Type or dictate here (stays on this device)",
      exercise: "Exercise",
      rightNow: "Right now",
      forTomorrow: "For tomorrow",
      tomorrowTitle: "One small step for tomorrow",
      why: "Why this helps:",
      addStep: "Add for tomorrow",
      added: "Added ✓",
      newChat: "New conversation",
      stepsTitle: "Small steps",
      stepsSub: "One small step a day",
      stepsEmpty: "Steps suggested at the end of a conversation will appear here.",
      remind: "Remind me in 1 hour",
      remindDemo: "In 1 min (demo)",
      reminderSet: "Reminder set ✓",
      remove: "Remove",
      reminderToast: (t) => `Reminder: "${t}"`,
      streak: (n) => `${n} day streak`,
      celebrate: "Well done! Small steps add up.",
      deleteData: "Delete my data",
      deleteSure: "Sure? Everything will be erased. Tap again.",
      tabTalk: "Talk",
      tabSteps: "Small steps",
      urgentTitle: "You are not alone",
      urgentText: "Talk to a trained person right now. The call is free.",
      emergency: "Emergency",
      trustSomeone: "Message someone you trust: \"Can you come and be with me right now?\"",
      urgentBack: "Back to the conversation",
      safeYes: "Yes",
      safeNo: "No",
      safeUnsure: "Not sure",
      moods: ["Very bad", "Not good", "Okay", "Good", "Very good"],
      feelOk: "That's the one",
      feelHint: "Swipe or tap to choose",
      demoMode: "Demo mode: no AI key is set, so Saathi is using its built in replies.",
      previewMic: "The mic doesn't work in this preview. Type instead, or open the app in Chrome.",
      chromeTip: "This browser can't understand voice. Open Saathi in Chrome, or type here.",
      langBtn: "हिन्दी",
      voiceSpeed: "Voice speed",
      sessionSaved: "Conversation saved",
      ages: [["u18", "Under 18"], ["18-24", "18 to 24"], ["25-34", "25 to 34"], ["35-49", "35 to 49"], ["50+", "50+"]],
      genders: [["man", "Male"], ["woman", "Female"], ["neutral", "Prefer not to say"]],
    },
  };

  // =====================================================================
  // Storage (safe: works in guest mode and when storage is blocked)
  // =====================================================================
  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : JSON.parse(v);
      } catch (_) {
        return fallback;
      }
    },
    set(key, value) {
      if (key !== "saathi.lang" && state && state.profile && state.profile.remember === false) return;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (_) {
        /* storage unavailable: keep working in memory */
      }
    },
    clearAll() {
      try {
        Object.keys(localStorage)
          .filter((k) => k.startsWith("saathi."))
          .forEach((k) => localStorage.removeItem(k));
      } catch (_) {}
    },
  };

  // =====================================================================
  // State
  // =====================================================================
  const state = {
    lang: store.get("saathi.lang", "hi"),
    voice: store.get("saathi.voice", true),
    speed: store.get("saathi.speed", 1.25),
    size: store.get("saathi.size", "m"),
    profile: store.get("saathi.profile", null),
    sessions: store.get("saathi.sessions", []),
    steps: store.get("saathi.steps", []),
    doneDays: store.get("saathi.doneDays", []),
    health: { ai_enabled: false, wispr_enabled: false },
    busy: false,
  };
  let conv = null;

  const draft = { name: "", age: null, gender: null, topic: null, personaGender: "f", showAll: false };

  // =====================================================================
  // Helpers
  // =====================================================================
  const $ = (id) => document.getElementById(id);
  const t = (key, ...args) => {
    const v = T[state.lang][key];
    return typeof v === "function" ? v(...args) : v;
  };
  const isMobile = () => window.matchMedia("(max-width: 760px)").matches;
  const pg = () => (state.profile ? state.profile.personaGender : draft.personaGender) || "f";
  const ug = () => {
    const g = state.profile ? state.profile.gender : draft.gender;
    return g === "woman" || g === "man" ? g : "neutral";
  };
  const persona = () => NB.personas[(state.profile && state.profile.persona) || "zoya"];
  const personaName = (p, g) => (state.lang === "hi" ? p.names_hi : p.names)[g || pg()];
  const fillT = (key, values) => E.fill(t(key), pg(), ug(), values);

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(label, cls, onClick) {
    const b = el("button", cls || "chip", label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  let toastTimer = null;
  function toast(text) {
    const box = $("toast");
    box.textContent = text;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (box.hidden = true), 4500);
  }

  // =====================================================================
  // The mark: two companions. Tinted per persona.
  // =====================================================================
  function mix(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const m = (c) => Math.round(c + (255 - c) * amount);
    return `rgb(${m(r)},${m(g)},${m(b)})`;
  }
  function darken(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const d = (c) => Math.round(c * (1 - amount));
    return `rgb(${d((n >> 16) & 255)},${d((n >> 8) & 255)},${d(n & 255)})`;
  }

  function markSVG(stateName, tint) {
    const main = tint || "#7466d9";
    const light = tint ? mix(tint, 0.5) : "#b9b1f0";
    const deep = tint ? darken(tint, 0.35) : "#4a3fa8";
    const wide = stateName === "listening";
    const calm = stateName === "calm";
    const fw = 'stroke="#fff" stroke-width="1.9" fill="none" stroke-linecap="round"';
    const fd = `stroke="${deep}" stroke-width="1.5" fill="none" stroke-linecap="round"`;
    const bigEyes = calm
      ? `<path d="M37 43 Q40 40.5 43 43" ${fw}/><path d="M47 43 Q50 40.5 53 43" ${fw}/>`
      : `<ellipse cx="40" cy="43" rx="${wide ? 2.5 : 2}" ry="${wide ? 3.6 : 3}" fill="#fff"/><ellipse cx="50" cy="43" rx="${wide ? 2.5 : 2}" ry="${wide ? 3.6 : 3}" fill="#fff"/>`;
    const smallEyes = calm
      ? `<path d="M58 50 Q60 48 62 50" ${fd}/><path d="M65 50 Q67 48 69 50" ${fd}/>`
      : `<ellipse cx="60" cy="50" rx="${wide ? 1.9 : 1.6}" ry="${wide ? 2.8 : 2.3}" fill="${deep}"/><ellipse cx="67" cy="50" rx="${wide ? 1.9 : 1.6}" ry="${wide ? 2.8 : 2.3}" fill="${deep}"/>`;
    const bigMouth = calm ? "M40 52.5 Q44 56 48 52.5" : "M41 53 Q44 54.8 47 53";
    const smallMouth = calm ? "M60.5 55.5 Q63.5 58 66.5 55.5" : "M61.5 56 Q63.5 57.4 65.5 56";
    return (
      `<svg viewBox="0 0 100 100" class="mark ${stateName}" aria-hidden="true"><g transform="translate(0 4)">` +
      `<circle class="c1" cx="42" cy="47" r="22" fill="${main}"/>` +
      `<g class="c2g"><circle class="c2" cx="66" cy="53" r="15" fill="${light}"/>${smallEyes}` +
      `<circle cx="72" cy="56" r="1.9" fill="#f3b6c8"/><path d="${smallMouth}" ${fd}/></g>` +
      `${bigEyes}<circle cx="35" cy="51" r="2.3" fill="#f3b6c8"/><path d="${bigMouth}" ${fw}/></g></svg>`
    );
  }

  function setMark(slot, stateName, tint) {
    if (!slot) return;
    slot.dataset.mark = stateName;
    slot.innerHTML = markSVG(stateName, tint === undefined ? slot.dataset.tint : tint);
  }

  function renderAllMarks() {
    document.querySelectorAll(".mark-slot").forEach((s) => setMark(s, s.dataset.mark || "idle"));
  }

  function faceSVG(level) {
    const mouths = ["M13 25 Q20 18 27 25", "M13 24 Q20 20.5 27 24", "M13 23 L27 23", "M13 22 Q20 26.5 27 22", "M12 21 Q20 29 28 21"];
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#efedfc"/><circle cx="14" cy="16" r="2" fill="#4a3fa8"/><circle cx="26" cy="16" r="2" fill="#4a3fa8"/><path d="${mouths[level - 1]}" stroke="#4a3fa8" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
  }

  // =====================================================================
  // Speaking (browser text to speech; text is always shown too)
  // =====================================================================
  let currentAudio = null;
  // Saathi's lines are spoken one after another, never on top of each other.
  // A new user action (speaking, typing, muting) clears the queue.
  const speechQueue = [];
  let speaking = false;
  let speechRun = 0;

  function stopSpeaking() {
    speechQueue.length = 0;
    speaking = false;
    speechRun += 1;
    if (currentAudio) {
      try {
        currentAudio.pause();
      } catch (_) {}
      currentAudio = null;
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function browserSpeak(text, gender, done) {
    if (!("speechSynthesis" in window)) return done();
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = state.lang === "hi" ? "hi-IN" : "en-IN";
      const voices = window.speechSynthesis.getVoices();
      const match = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(state.lang));
      if (match) u.voice = match;
      u.rate = state.speed;
      u.pitch = gender === "f" ? 1.1 : 0.8;
      u.onend = done;
      u.onerror = done;
      window.speechSynthesis.speak(u);
    } catch (_) {
      done(); /* audio failed: the text is still on screen */
    }
  }

  // One audio element, unlocked by the first tap. Phones (iOS especially) block
  // sound that starts after a network wait unless the element was unlocked by a tap.
  const player = new Audio();
  player.preload = "auto";
  let audioUnlocked = false;
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      player.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
      const p = player.play();
      if (p && p.catch) p.catch(() => (audioUnlocked = false));
    } catch (_) {
      audioUnlocked = false;
    }
    try {
      if (window.speechSynthesis) window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
    } catch (_) {}
  }
  document.addEventListener("pointerdown", unlockAudio, { capture: true });
  document.addEventListener("keydown", unlockAudio, { capture: true });

  // Natural voice clips, fetched once and kept for this visit, so a line can be
  // fetched while the one before it is still playing.
  const voiceCache = new Map();
  const naturalVoice = () => state.health.voice && !window.SAATHI_DEMO && !state.voiceBroken;
  function fetchVoice(text, gender) {
    const key = `${state.lang}|${gender}|${text}`;
    if (voiceCache.has(key)) return voiceCache.get(key);
    const job = fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.slice(0, 2500), lang: state.lang, gender }),
    }).then((res) => {
      if (!res.ok) {
        // Out of credits or a bad key will not fix itself: stop asking for this visit.
        if (res.status === 502 || res.status === 503) state.voiceBroken = true;
        throw new Error(`HTTP ${res.status}`);
      }
      return res.blob();
    });
    job.catch(() => voiceCache.delete(key));
    voiceCache.set(key, job);
    if (voiceCache.size > 80) voiceCache.delete(voiceCache.keys().next().value);
    return job;
  }
  // Fetch ahead, for lines we know are coming (an exercise's steps).
  function prefetchVoice(texts, gender) {
    if (!state.voice || !naturalVoice()) return;
    texts.filter(Boolean).forEach((x) => fetchVoice(x, gender || pg()).catch(() => {}));
  }

  // Long replies are spoken sentence by sentence: the first one starts sooner.
  function splitForSpeech(text) {
    const parts = String(text).match(/[^.!?\u0964]+[.!?\u0964]*["')\]]*\s*/g) || [text];
    const out = [];
    parts.forEach((s) => {
      s = s.trim();
      if (!s) return;
      // Very short bits ride with the one before, so the voice doesn't stutter.
      if (out.length && (s.length < 12 || out[out.length - 1].length < 12)) out[out.length - 1] += " " + s;
      else out.push(s);
    });
    return out.length ? out : [String(text)];
  }

  function speak(text, gender) {
    if (!state.voice || !text) return;
    const g = gender || pg();
    splitForSpeech(text).forEach((part) => {
      if (naturalVoice()) fetchVoice(part, g).catch(() => {});
      speechQueue.push([part, g]);
    });
    if (!speaking) playNext();
  }

  async function playNext() {
    const item = speechQueue.shift();
    if (!item) {
      speaking = false;
      return;
    }
    speaking = true;
    const run = speechRun;
    const [text, gender] = item;
    let finished = false;
    const done = () => {
      if (finished || run !== speechRun) return;
      finished = true;
      setTimeout(playNext, 120);
    };
    // Natural voice (Sarvam or ElevenLabs) when a key is set on the server.
    if (naturalVoice()) {
      try {
        const blob = await fetchVoice(text, gender);
        if (run !== speechRun) return; // stopped while loading
        const url = URL.createObjectURL(blob);
        player.onended = () => {
          URL.revokeObjectURL(url);
          done();
        };
        player.onerror = () => {
          URL.revokeObjectURL(url);
          done();
        };
        player.src = url;
        player.playbackRate = state.speed;
        currentAudio = player;
        await player.play();
        return;
      } catch (err) {
        console.warn("Natural voice failed, using the browser voice", err);
        if (run !== speechRun) return;
      }
    }
    browserSpeak(text, gender, done);
  }

  // =====================================================================
  // Chat rendering
  // =====================================================================
  const msgs = () => $("messages");
  const scrollDown = () => (msgs().scrollTop = msgs().scrollHeight);

  function botRow(text, opts = {}) {
    lastChoice = null;
    const row = el("div", "row bot");
    const m = el("div", "mark-slot");
    m.dataset.tint = persona().tint;
    setMark(m, opts.mark || "idle", persona().tint);
    row.appendChild(m);
    const bubble = el("div", "bubble", text);
    row.appendChild(bubble);
    msgs().appendChild(row);
    if (!opts.silent) speak(text);
    if (conv) {
      conv.history.push({ role: "assistant", text });
      saveLastChat();
    }
    scrollDown();
    return row;
  }

  function sysRow(text, buttons) {
    const row = el("div", "sys");
    row.appendChild(el("p", null, text));
    if (buttons && buttons.length) row.appendChild(actionsBox(buttons));
    msgs().appendChild(row);
    scrollDown();
    return row;
  }

  // ---------- Answer by voice: say the answer instead of tapping it ----------
  // The buttons stay; this only adds a spoken way to press them.
  let lastChoice = null;
  const VOICE_WORDS = {
    yes: ["haan", "haa", "han", "haan ji", "ha ji", "ji haan", "ji", "yes", "yeah", "yep", "yup", "sahi", "sahi hai", "bilkul", "theek", "theek hai", "thik hai", "right", "correct", "exactly", "हाँ", "हां", "जी", "जी हाँ", "सही", "बिल्कुल", "ठीक है"],
    notQuite: ["nahi", "nahin", "nai", "na", "no", "nope", "not quite", "not really", "not right", "not exactly", "galat", "theek nahi", "thik nahi", "sahi nahi", "poora nahi", "pura nahi", "ji nahi", "नहीं", "पूरा नहीं", "ग़लत", "गलत", "सही नहीं", "ठीक नहीं"],
    keepTalking: ["keep talking", "baat karte", "baat karni", "aur baat", "talk", "बात करते", "बात करनी", "और बात"],
    resumeYes: ["continue", "continue karo", "aage", "aage badho", "pichli", "pichhli", "wahi se", "wahin se", "last time", "previous", "आगे", "पिछली", "वहीं से"],
    resumeNo: ["afresh", "fresh", "start afresh", "start fresh", "new", "naya", "nayi", "naye sire", "shuru se", "नए सिरे", "नई", "शुरू से"],
    anotherExercise: ["another exercise", "aur exercise", "doosra exercise", "dusra exercise", "ek aur", "और अभ्यास", "दूसरा अभ्यास"],
  };
  const MOOD_WORDS = {
    moods3_1: ["very heavy", "bahut bhari", "bahut bura", "terrible", "awful", "very bad", "बहुत भारी", "बहुत बुरा"],
    moods3_2: ["not good", "not great", "theek nahi", "thik nahi", "pareshan", "pareshaan", "udaas", "sad", "upset", "low", "ठीक नहीं", "परेशान", "उदास"],
    moods3_4: ["okay", "ok", "i'm okay", "im okay", "fine", "good", "theek hoon", "thik hoon", "theek hu", "thik hu", "accha", "achha", "ठीक हूँ", "ठीक हूं", "अच्छा"],
    moodsEnd_1: ["still heavy", "ab bhi bhari", "abhi bhi bhari", "same", "waisa hi", "vaisa hi", "अब भी भारी", "वैसा ही"],
    moodsEnd_3: ["a bit lighter", "bit lighter", "little better", "bit better", "thoda halka", "thoda better", "थोड़ा हल्का", "थोड़ा बेहतर"],
    moodsEnd_5: ["much better", "kaafi better", "kafi better", "bahut better", "bahut accha", "काफ़ी बेहतर", "काफी बेहतर", "बहुत बेहतर"],
  };
  const normSpeech = (s) => String(s || "").toLowerCase().replace(/[.,!?\u0964"'\u2019\u201c\u201d():;]/g, " ").replace(/\s+/g, " ").trim();
  function wordsForLabel(label) {
    const out = [label];
    Object.keys(VOICE_WORDS).forEach((k) => {
      if (T.hi[k] === label || T.en[k] === label) out.push(...VOICE_WORDS[k]);
    });
    ["moods3", "moodsEnd"].forEach((kind) => {
      [T.hi[kind], T.en[kind]].forEach((list) =>
        (list || []).forEach(([level, l]) => {
          if (l === label) out.push(...(MOOD_WORDS[`${kind}_${level}`] || []));
        })
      );
    });
    return out.map(normSpeech).filter(Boolean);
  }
  function saidWord(text, w) {
    if (/[a-z0-9]/.test(w)) {
      const esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^| )${esc}( |$)`).test(text);
    }
    return text.includes(w);
  }
  // Which button a short spoken or typed answer means, if any. Longest match wins;
  // a tie between two buttons means we're not sure, so it is treated as a normal message.
  function choiceFromSpeech(text) {
    if (!lastChoice || !lastChoice.isConnected) return null;
    const n = normSpeech(text);
    if (!n || n.split(" ").length > 6) return null;
    let best = null, bestLen = 0, tie = false;
    lastChoice.querySelectorAll("button").forEach((btn) => {
      if (btn.disabled) return;
      wordsForLabel(btn.dataset.label || btn.textContent).forEach((w) => {
        if (!saidWord(n, w)) return;
        if (w.length > bestLen) {
          best = btn;
          bestLen = w.length;
          tie = false;
        } else if (w.length === bestLen && best !== btn) tie = true;
      });
    });
    return tie ? null : best;
  }

  // "saans wala exercise karao", "start breathing": open that exercise by voice.
  const EXERCISE_WORDS = {
    breathing: ["breathing", "breathe", "saans", "sans", "साँस", "सांस"],
    bhramari: ["bhramari", "humming", "भ्रामरी"],
    senses_54321: ["5 4 3 2 1", "54321", "senses", "इंद्रिय"],
    grounding: ["grounding", "anchor", "zameen", "ज़मीन", "जमीन"],
    unhooking: ["unhook", "unhooking"],
    thought_clouds: ["cloud", "clouds", "badal", "बादल"],
    music_breath: ["music", "breathwork", "breathing with music", "sangeet", "संगीत", "gaana"],
    calm_sound: ["sound", "frequency", "calming sound", "dhun", "धुन", "awaaz", "आवाज़"],
    shrink_worry: ["shrink", "chhota karo", "छोटा करो", "shrink the worry"],
    worry_time: ["worry time", "chinta", "चिंता"],
    making_room: ["making room"],
    self_compassion: ["kind to yourself", "self compassion"],
    muscle_relax: ["muscle", "relax", "relaxation"],
    wind_down: ["sleep", "neend", "नींद"],
    journaling: ["writing", "journal", "likhna", "लिखना"],
    unsent_letter: ["letter", "chitthi", "चिट्ठी"],
    gratitude: ["gratitude", "good things", "अच्छी बातें"],
    values: ["what matters", "values"],
    problem_steps: ["small steps", "chhote kadam", "छोटे कदम"],
    boundary_sentence: ["boundary"],
    reach_out: ["reach out", "reaching out"],
    pleasant_activity: ["pleasant"],
    control_sort: ["in my hands", "haath mein", "हाथ में"],
    think_through: ["think it through", "faisla", "faisle", "decision", "फ़ैसला", "फैसला"],
  };
  const EXERCISE_ASK = /(exercise|abhyas|abhyaas|अभ्यास|karao|karwao|kara do|chalao|start|shuru|करवाओ|कराओ|शुरू)/;
  const EXERCISE_ANY = /(exercise|abhyas|abhyaas|अभ्यास)/;
  function exerciseFromSpeech(text) {
    const n = normSpeech(text);
    if (!n || n.split(" ").length > 8 || !EXERCISE_ASK.test(n)) return null;
    let best = null, bestLen = 0;
    Object.keys(EXERCISE_WORDS).forEach((id) => {
      if (!NB.tools[id]) return;
      EXERCISE_WORDS[id].forEach((w) => {
        if (saidWord(n, normSpeech(w)) && w.length > bestLen) {
          best = id;
          bestLen = w.length;
        }
      });
    });
    if (best) return best;
    return EXERCISE_ANY.test(n) ? "*" : null; // "koi exercise karao": show them all
  }

  function actionsBox(buttons) {
    const box = el("div", "actions");
    buttons.forEach(([label, fn, cls]) => {
      const b = button(label, cls || "chip", (ev) => {
          box.querySelectorAll("button").forEach((b) => (b.disabled = true));
          stopSpeaking();
          // Show which one was picked: it fills with colour, the others fade.
          if (ev && ev.currentTarget) ev.currentTarget.classList.add("chosen");
          fn();
        });
      b.dataset.label = label;
      box.appendChild(b);
    });
    return box;
  }

  function actionsRow(buttons) {
    const row = el("div", "row-actions");
    const box = actionsBox(buttons);
    lastChoice = box; // the question these buttons answer can now be answered by voice too
    row.appendChild(box);
    msgs().appendChild(row);
    scrollDown();
    return row;
  }

  function userRow(text) {
    msgs().querySelectorAll(".fix-btn").forEach((b) => b.remove());
    const row = el("div", "row user");
    const wrap = el("div", "user-wrap");
    const bubble = el("div", "bubble", text);
    wrap.appendChild(bubble);
    const fix = button(t("fixIt"), "fix-btn", () => startFix(row));
    wrap.appendChild(fix);
    row.appendChild(wrap);
    msgs().appendChild(row);
    if (conv) conv.history.push({ role: "user", text });
    scrollDown();
    return row;
  }

  function typingRow(mode) {
    const row = el("div", "row bot typing-row");
    const m = el("div", "mark-slot");
    setMark(m, "thinking", persona().tint);
    row.appendChild(m);
    const bubble = el("div", "bubble typing");
    const transcribing = mode === "transcribe";
    const label = el("span", "typing-label", transcribing ? t("transcribing") : fillT("thinking", { name: personaName(persona()) }));
    bubble.appendChild(label);
    // A long wait feels broken: after 4 seconds, reassure that Saathi is still with them.
    const later = setTimeout(() => {
      label.textContent = transcribing ? t("stillTranscribing") : fillT("stillThinking", { name: personaName(persona()) });
    }, 4000);
    const dots = el("span", "dots");
    dots.append(el("i"), el("i"), el("i"));
    bubble.appendChild(dots);
    row.appendChild(bubble);
    msgs().appendChild(row);
    setMark($("headerMark"), "thinking", persona().tint);
    scrollDown();
    return {
      remove() {
        clearTimeout(later);
        row.remove();
        setMark($("headerMark"), "idle", persona().tint);
      },
    };
  }

  // Feelings strip: swipe or tap a feeling, the sound wave follows it,
  // then confirm. Used at the start and the end of a talk so they match.
  function feelingStrip(onPick, startAt = 3) {
    const row = el("div", "row-actions");
    const box = el("div", "feel-strip");
    const wave = el("div", "feel-wave");
    const bars = [];
    for (let i = 0; i < 29; i++) {
      const b = el("i");
      wave.appendChild(b);
      bars.push(b);
    }
    const track = el("div", "feel-track");
    const labels = t("moods");
    let current = startAt;
    let locked = false;
    const pills = labels.map((label, i) => {
      const b = el("button", "mood-btn feel-pill", label);
      b.type = "button";
      b.addEventListener("click", () => select(i + 1, true));
      track.appendChild(b);
      return b;
    });
    function drawWave(level) {
      // Calmer feelings = gentler, lower wave; harder feelings = taller, jagged wave.
      const amp = [1, 0.85, 0.6, 0.45, 0.35][level - 1];
      bars.forEach((b, i) => {
        const d = Math.abs(i - 14) / 14;
        const jag = level <= 2 ? (i % 2 ? 0.55 : 1) : (i % 3 ? 0.85 : 1);
        const h = Math.max(6, Math.round(54 * amp * (1 - d * d) * jag));
        b.style.height = h + "px";
        b.classList.toggle("peak", Math.abs(i - 14) <= 1);
      });
    }
    function select(level, scroll) {
      if (locked) return;
      current = level;
      pills.forEach((p, i) => p.classList.toggle("on", i === level - 1));
      drawWave(level);
      if (scroll) pills[level - 1].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    let timer = null;
    track.addEventListener("scroll", () => {
      if (locked) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const mid = track.getBoundingClientRect().left + track.clientWidth / 2;
        let best = 0, dist = Infinity;
        pills.forEach((p, i) => {
          const r = p.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - mid);
          if (d < dist) { dist = d; best = i; }
        });
        if (best + 1 !== current) select(best + 1, false);
      }, 120);
    });
    const ok = button(t("feelOk"), "feel-ok", () => {
      locked = true;
      pills.forEach((p) => (p.disabled = true));
      ok.disabled = true;
      box.classList.add("done");
      onPick(current);
    });
    box.append(wave, track, el("div", "feel-hint", t("feelHint")), ok);
    row.appendChild(box);
    msgs().appendChild(row);
    select(current, false);
    requestAnimationFrame(() => pills[current - 1].scrollIntoView({ inline: "center", block: "nearest" }));
    scrollDown();
  }
  // Three plain quick replies: easier than a slider, and they read like a chat.
  function quickMood(options, onPick) {
    actionsRow(options.map(([level, label]) => [label, () => onPick(level), "chip"]));
  }
  const moodPicker = (onPick) => quickMood(t("moods3"), onPick);
  const numberPicker = (onPick) => quickMood(t("moodsEnd"), onPick);

  // =====================================================================
  // Getting text for a step: AI or notebook
  // =====================================================================
  // One step of the demo flow: the hand-written line, or Gemini's version of it.
  async function sceneTurn(key, stage, text) {
    const local = E.sceneLine(conv.scene, key, text, state.lang, pg(), ug());
    if (!state.health.ai_enabled) {
      await new Promise((r) => setTimeout(r, 600));
      return local;
    }
    const res = await getTurn(stage, text, local.text);
    return res && res.text ? res : local;
  }

  async function getTurn(stage, message, guide) {
    const payload = {
      guide: guide || null,
      stage,
      message: message || "",
      lang: state.lang,
      topic: E.topicFeeling(conv.topic),
      persona: state.profile.persona,
      persona_gender: pg(),
      user_gender: ug(),
      used: conv.used.slice(-30),
      turn: Math.max(1, conv.turns),
      current: conv.feeling,
      history: conv.history.slice(-10).map((h) => ({ role: h.role, text: String(h.text).slice(0, 1900) })),
    };
    const local = () =>
      E.turn({ stage, message, lang: state.lang, topic: E.topicFeeling(conv.topic), personaGender: pg(), userGender: ug(), used: conv.used, turnNo: Math.max(1, conv.turns), current: conv.feeling });
    if (window.SAATHI_DEMO) {
      await new Promise((r) => setTimeout(r, 650));
      return local();
    }
    try {
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn("Server unreachable, using the notebook in the browser", err);
      return local();
    }
  }

  // =====================================================================
  // The conversation (S6 to S13)
  // =====================================================================
  function newConv() {
    return {
      turns: 0,
      confirmed: 0,
      used: [],
      feeling: null,
      topic: (state.profile && state.profile.topic) || "general",
      lastUser: "",
      allUser: [],
      stage: "message",
      moodStart: null,
      failStreak: 0,
      offers: 0,
      sinceOffer: 0,
      toolsDone: [],
      afterTool: false,
      scene: null,
      sceneStep: 0,
      sceneExplored: false,
      decision: false,
      decisionOffered: false,
      chosenStep: null,
      history: [],
    };
  }

  // The last chat is kept on this phone (only if the user chose to save their information),
  // so a returning user can pick up where they left off instead of explaining it all again.
  function saveLastChat() {
    if (!conv || conv.history.length < 2) return;
    store.set("saathi.lastChat", {
      date: new Date().toISOString(),
      topic: conv.topic,
      feeling: conv.feeling,
      history: conv.history.slice(-12),
    });
  }

  function lastChat() {
    const c = store.get("saathi.lastChat", null);
    if (!c || !Array.isArray(c.history) || c.history.length < 2) return null;
    // Older than 30 days: start afresh.
    if (Date.now() - Date.parse(c.date) > 30 * 24 * 3600 * 1000) return null;
    return c;
  }

  function startSession(opts = {}) {
    // Opening the app with a saved chat: ask before carrying on from it.
    const prev = opts.ask ? lastChat() : null;
    if (prev) {
      conv = newConv();
      msgs().textContent = "";
      renderHeader();
      conv.stage = "resume";
      const hello = state.profile.name ? (state.lang === "hi" ? `${state.profile.name} जी, ` : `${state.profile.name}, `) : "";
      const ask = t("resumeAsk");
      botRow(hello && state.lang === "en" ? hello + ask.charAt(0).toLowerCase() + ask.slice(1) : hello + ask);
      actionsRow([
        [t("resumeYes"), () => resumeLastChat(prev), "chip"],
        [t("resumeNo"), () => freshStart({ fresh: true }), "chip ghost"],
      ]);
      return;
    }
    freshStart(opts);
  }

  function resumeLastChat(prev) {
    stopSpeaking();
    conv = newConv();
    conv.topic = prev.topic || conv.topic;
    conv.feeling = prev.feeling || null;
    msgs().textContent = "";
    renderHeader();
    // Show the end of last time, faded, so they can see where they left off.
    const tail = prev.history.slice(-4);
    if (tail.length) msgs().appendChild(el("p", "earlier-label", t("earlier")));
    tail.forEach((h) => {
      const row = el("div", `row ${h.role === "user" ? "user" : "bot"} earlier`);
      row.appendChild(el("div", "bubble", h.text));
      msgs().appendChild(row);
    });
    conv.history = prev.history.slice(-12);
    conv.allUser = prev.history.filter((h) => h.role === "user").map((h) => h.text);
    conv.confirmed = 1; // they've been heard before: go straight to exploring
    botRow(t("resumeHello"));
    conv.stage = "message";
  }

  // fresh: they chose to start afresh, so don't bring up the last conversation.
  function freshStart(opts = {}) {
    stopSpeaking();
    conv = newConv();
    msgs().textContent = "";
    renderHeader();
    const p = persona();
    const last = state.sessions[state.sessions.length - 1];
    const name = personaName(p);
    let opener = E.line("checkin", state.lang, pg(), ug(), { name });
    if (opts.fresh) {
      opener = E.line("fresh_start", state.lang, pg(), ug(), { name });
    } else if (last && last.summary) {
      const hello = state.profile.name ? (state.lang === "hi" ? `${state.profile.name} जी, ` : `${state.profile.name}, `) : "";
      opener = hello + E.line("returning", state.lang, pg(), ug(), { summary: last.summary });
    }
    botRow(opener);
    moodPicker((level) => {
      conv.moodStart = level;
      const key = level <= 2 ? "mood_low" : level >= 4 ? "mood_high" : "mood_mid";
      botRow(E.line(key, state.lang, pg(), ug()));
    });
    conv.stage = "message";
  }

  async function handleUser(text, opts = {}) {
    text = (text || "").trim();
    if (!text) return;
    // They've said something new: stop reading out the old reply.
    stopSpeaking();
    // A short spoken answer to the buttons on screen ("haan", "thoda halka") presses that button.
    // Crisis words always skip this and go to the safety check below.
    if (!state.busy && !E.crisisLevel(text)) {
      const chosen = choiceFromSpeech(text);
      if (chosen) {
        if (opts.row) opts.row.querySelector(".bubble").textContent = text;
        else userRow(text);
        chosen.click();
        return;
      }
      const ex = conv && conv.stage !== "done" ? exerciseFromSpeech(text) : null;
      if (ex) {
        if (opts.row) opts.row.querySelector(".bubble").textContent = text;
        else userRow(text);
        return ex === "*" ? openExercises() : startExercise(ex);
      }
    }
    if (state.busy && conv) {
      // A reply is still on its way: show their words now, answer them next,
      // and show the outdated reply without reading it aloud.
      const row = opts.row || userRow(text);
      if (opts.row) opts.row.querySelector(".bubble").textContent = text;
      const lvl = E.crisisLevel(text);
      if (lvl) {
        conv.dropReply = true;
        conv.pending = null;
        return lvl === "strong" ? showCrisis() : askSafety();
      }
      conv.pending = { text, row };
      return;
    }
    if (state.busy) return;
    if (!conv || conv.stage === "done") startSession();
    if (conv.stage === "resume") conv.stage = "message";

    if (opts.row) {
      opts.row.querySelector(".bubble").textContent = text;
    } else {
      userRow(text);
    }

    // Safety first, before anything else.
    const level = E.crisisLevel(text);
    if (level === "strong") return showCrisis();
    if (level === "soft") return askSafety();

    conv.turns += 1;
    conv.sinceOffer += 1;
    conv.lastUser = text;
    conv.allUser.push(text);
    if (E.isDecision(text)) conv.decision = true;
    // Demo scene: a hand-written flow when the first message matches its story.
    // With a Gemini key, Gemini follows the same steps in its own words.
    if (!conv.scene && conv.turns === 1) conv.scene = E.sceneFor(text, conv.topic);
    state.busy = true;
    conv.pending = null;
    conv.dropReply = false;
    let next = null;
    const myConv = conv;
    const typing = typingRow();
    try {
      let res;
      const pause = () => new Promise((r) => setTimeout(r, 600));
      const wasAfterTool = conv.afterTool;
      if (conv.afterTool && conv.scene) {
        res = await sceneTurn("after_tool_reflect", "after", text);
      } else if (conv.afterTool && !state.health.ai_enabled) {
        await pause();
        res = E.afterToolReflect(text, state.lang, pg(), ug(), conv.used);
      } else if (conv.afterTool) {
        res = await getTurn("after", text);
      } else if (conv.scene && conv.sceneStep < 2) {
        res = await sceneTurn(conv.sceneStep === 0 ? "reflect1" : "reflect2", "reflect", text);
        conv.sceneStep += 1;
      } else {
        res = await getTurn("reflect", text);
      }
      typing.remove();
      // A new conversation was started while this reply was on its way: drop it,
      // and answer anything they've already said in the new one.
      if (conv !== myConv) {
        next = conv && conv.pending;
        if (conv) conv.pending = null;
        return;
      }
      if (conv.dropReply) {
        conv.dropReply = false;
        return;
      }
      // Only show server notices when AI is on (e.g. "AI did not respond"); demo mode has its own banner.
      if (res.notice && state.health.ai_enabled) showNotice(res.notice);
      if (res.crisis === "strong") return showCrisis(res.text);
      if (res.crisis === "soft") return askSafety(res.text);
      if (res.feeling && res.feeling !== "general") conv.feeling = res.feeling;
      if (res.raw) conv.used.push(res.raw);
      if (conv.pending) {
        // They already said more: keep this reply quiet and answer the new point.
        botRow(res.text, { silent: true });
        conv.afterTool = false;
        next = conv.pending;
        conv.pending = null;
        return;
      }
      botRow(res.text);
      // After an exercise: reflect what they noticed, then always ask how to go on
      // (keep talking, another exercise, or stop) instead of another yes/no loop.
      if (wasAfterTool) {
        conv.afterTool = false;
        return afterToolOffer();
      }
      conv.stage = "confirm";
      actionsRow([
        [t("yes"), onYes, "chip"],
        [t("notQuite"), onNotQuite, "chip ghost"],
      ]);
    } finally {
      state.busy = false;
      if (next) setTimeout(() => handleUser(next.text, { row: next.row }), 0);
    }
  }

  async function onYes() {
    conv.confirmed += 1;
    if (conv.afterTool) {
      conv.afterTool = false;
      return afterToolOffer();
    }
    // They chose "Keep talking": stay in the conversation for at least 8 more messages
    // before suggesting an exercise again.
    if (conv.keepTalking) {
      if (conv.sinceOffer >= KEEP_TALKING_ROUNDS) return offer();
      return explore();
    }
    // First time: offer an exercise after 2 confirmed reflections or 3 messages.
    if (conv.confirmed >= 2 || conv.sinceOffer >= 3) return offer();
    explore();
  }

  const KEEP_TALKING_ROUNDS = 8;
  function keepTalkingMode() {
    conv.keepTalking = true;
    conv.confirmed = 0;
    conv.sinceOffer = 0;
  }

  function onNotQuite() {
    botRow(E.line("not_quite", state.lang, pg(), ug()));
    conv.stage = "message";
  }

  async function explore() {
    const typing = typingRow();
    let res;
    if (conv.scene && !conv.sceneExplored) {
      conv.sceneExplored = true;
      res = await sceneTurn("explore1", "explore", conv.lastUser);
    } else {
      res = await getTurn("explore", conv.lastUser);
    }
    typing.remove();
    // All questions used: move on rather than repeat one.
    if (res.exhausted || !res.text) return offer(true);
    if (res.raw) conv.used.push(res.raw);
    botRow(res.text);
    conv.stage = "message";
  }

  function offer(final) {
    conv.stage = "offer";
    conv.offers += 1;
    const last = final || conv.offers >= 2;
    // They seem to face a decision: offer to think it through together first.
    if (conv.decision && !conv.toolsDone.includes("think_through") && !conv.decisionOffered) {
      conv.decisionOffered = true;
      botRow(E.line("offer_decide", state.lang, pg(), ug()));
      actionsRow([
        [t("thinkNow"), runDecision, "chip"],
        [t("tryExercise"), showTools, "chip ghost"],
        [
          t("keepTalking"),
          () => {
            keepTalkingMode();
            explore();
          },
          "chip ghost",
        ],
      ]);
      return;
    }
    if (conv.scene && conv.offers === 1) botRow(E.sceneLine(conv.scene, "offer", conv.lastUser, state.lang, pg(), ug()).text);
    else botRow(E.line(last && conv.offers > 1 ? "offer_again" : "offer", state.lang, pg(), ug()));
    const buttons = [
      [t("tryExercise"), showTools, "chip"],
      [
        t("keepTalking"),
        () => {
          keepTalkingMode();
          explore();
        },
        "chip ghost",
      ],
    ];
    if (last) buttons.push([t("stopToday"), closeSession, "chip ghost"]);
    actionsRow(buttons);
  }

  // After an exercise: a calm moment, then ask what they noticed and let them keep talking.
  function afterTool(toolId) {
    conv.toolsDone.push(toolId);
    setMark($("headerMark"), "calm", persona().tint);
    setTimeout(() => setMark($("headerMark"), "idle", persona().tint), 5000);
    // One message, one question: "Well done. What did you notice…?"
    // The scene's line talks about "both columns": only right after the two-column exercise.
    const sceneLine = conv.scene && toolId === "control_sort";
    const ask = sceneLine ? E.sceneLine(conv.scene, "after_tool", "", state.lang, pg(), ug()).text : E.line("after_tool", state.lang, pg(), ug());
    botRow(`${E.line("tool_done", state.lang, pg(), ug())} ${ask}`, { mark: "calm" });
    conv.afterTool = true;
    conv.confirmed = 0;
    conv.sinceOffer = 0;
    conv.stage = "message";
  }

  function afterToolOffer() {
    conv.stage = "offer";
    botRow(E.line("after_tool_offer", state.lang, pg(), ug()));
    actionsRow([
      [
        t("keepTalking"),
        () => {
          conv.afterTool = false;
          keepTalkingMode();
          explore();
        },
        "chip",
      ],
      [t("anotherExercise"), showTools, "chip ghost"],
      [t("stopToday"), closeSession, "chip ghost"],
    ]);
  }

  // "Think it through": a decision helper, offered whatever the topic.
  function runDecision() {
    const tool = E.tool("think_through", state.lang, pg(), ug());
    runTool(tool, (chosen) => {
      if (chosen) conv.chosenStep = chosen;
      afterTool(tool.id);
    });
  }

  // The feelings in this conversation, strongest first: the latest one the AI or the
  // notebook heard, then everything they've said so far, then the topic they picked.
  function rankedFeelings() {
    const NB = E.NB;
    return [conv.feeling, ...E.detectFeelings(conv.allUser.join(" ")), E.topicFeeling(conv.topic)].filter(
      (f, i, arr) => f && NB.feelings[f] && f !== "good" && arr.indexOf(f) === i
    );
  }

  function pickTools() {
    const fallback = ["breathing", "self_compassion", "grounding", "gratitude", "making_room", "bhramari"];
    const ranked = rankedFeelings();
    const feelingIds = ranked.flatMap((f) => E.NB.feelings[f].tools);
    const sceneIds = conv.scene ? E.NB.scenes[conv.scene].tools : [];
    // A feeling heard in their own words comes first; the demo story's exercises follow.
    const ids = conv.feeling && E.NB.feelings[conv.feeling] ? [...feelingIds, ...sceneIds] : [...sceneIds, ...feelingIds];
    const first = conv.decision ? ["think_through"] : [];
    const pool = [...first, ...ids, ...E.NB.general.tools, ...fallback].filter((id, i, arr) => arr.indexOf(id) === i && !conv.toolsDone.includes(id));
    return pool.slice(0, 2).map((id) => E.tool(id, state.lang, pg(), ug()));
  }

  // What to carry into tomorrow: the demo flow's step, or the feeling's small step.
  function tomorrowStep() {
    return conv.scene
      ? E.sceneLine(conv.scene, "small_step", "", state.lang, pg(), ug()).text
      : E.smallStep(rankedFeelings()[0] || conv.feeling || E.topicFeeling(conv.topic), state.lang, ug());
  }

  // Two kinds of help: one exercise to do right now, one small task for tomorrow.
  function showTools() {
    conv.stage = "tools";
    botRow(E.line("pick_tool", state.lang, pg(), ug()));
    const [tool] = pickTools();
    const row = el("div", "tool-cards");
    const now = el("div", "card tool-card now-card");
    now.appendChild(el("div", "meta", `${t("rightNow")} · ${t("minutes", tool.minutes)}`));
    now.appendChild(el("h3", null, tool.title));
    now.appendChild(el("p", null, tool.why));
    now.appendChild(
      button(t("start"), "card-btn", () => {
        now.querySelector("button").disabled = true;
        runTool(tool, (chosen) => {
          if (chosen) conv.chosenStep = chosen;
          afterTool(tool.id);
        });
      })
    );
    row.appendChild(now);
    const stepText = tomorrowStep();
    if (stepText && conv.tomorrowAdded !== stepText) {
      const later = el("div", "card tool-card tomorrow-card");
      later.appendChild(el("div", "meta", t("forTomorrow")));
      later.appendChild(el("h3", null, t("tomorrowTitle")));
      later.appendChild(el("p", null, stepText));
      const add = button(t("addStep"), "card-btn ghost-btn", () => {
        addStep(stepText);
        conv.tomorrowAdded = stepText;
        if (!conv.chosenStep) conv.chosenStep = stepText;
        add.textContent = t("added");
        add.disabled = true;
        botRow(E.line("tomorrow_added", state.lang, pg(), ug()));
      });
      later.appendChild(add);
      row.appendChild(later);
    }
    msgs().appendChild(row);
    const extra = [];
    if (tool.id !== "think_through" && !conv.toolsDone.includes("think_through")) extra.push([t("thinkThrough"), runDecision, "chip ghost"]);
    actionsRow([...extra, [t("skipBoth"), closeSession, "chip ghost"]]);
    scrollDown();
  }

  async function closeSession() {
    conv.stage = "close";
    const typing = typingRow();
    const res = conv.scene
      ? (await new Promise((r) => setTimeout(r, 500)), E.sceneLine(conv.scene, "summary", "", state.lang, pg(), ug()))
      : await getTurn("summary", conv.allUser.join(" \n"));
    typing.remove();
    const summary = res.crisis ? E.turn({ stage: "summary", message: "", lang: state.lang, topic: E.topicFeeling(conv.topic) }).text : res.text;
    botRow(E.line("close", state.lang, pg(), ug(), { summary }));
    numberPicker((moodEnd) => {
      state.sessions.push({
        date: new Date().toISOString(),
        summary,
        feeling: conv.feeling || E.topicFeeling(conv.topic) || conv.topic,
        moodStart: conv.moodStart,
        moodEnd,
        persona: state.profile.persona,
      });
      state.sessions = state.sessions.slice(-30);
      store.set("saathi.sessions", state.sessions);
      // Show how the mood moved, when it went up.
      if (conv.moodStart && moodEnd > conv.moodStart) {
        botRow(E.line("mood_up", state.lang, pg(), ug(), { start: t("moods")[conv.moodStart - 1], end: t("moods")[moodEnd - 1] }), { mark: "calm" });
        setMark($("headerMark"), "calm", persona().tint);
      }
      const card = el("div", "card step-card");
      if (conv.chosenStep) {
        card.appendChild(el("div", "meta", E.line("step_chosen", state.lang, pg(), ug())));
        card.appendChild(el("p", null, conv.chosenStep));
        const done = button(t("added"), "card-btn", () => {});
        done.disabled = true;
        card.appendChild(done);
      } else {
        const stepText = conv.scene
          ? E.sceneLine(conv.scene, "small_step", "", state.lang, pg(), ug()).text
          : E.smallStep(rankedFeelings()[0] || conv.feeling || E.topicFeeling(conv.topic), state.lang, ug());
        card.appendChild(el("div", "meta", E.line("small_step_offer", state.lang, pg(), ug())));
        card.appendChild(el("p", null, stepText));
        const add = button(t("addStep"), "card-btn", () => {
          addStep(stepText);
          add.textContent = t("added");
          add.disabled = true;
        });
        card.appendChild(add);
      }
      msgs().appendChild(card);
      botRow(E.line("next_checkin", state.lang, pg(), ug()) + " " + E.line("close_thanks", state.lang, pg(), ug()));
      actionsRow([
        [t("remindTomorrow"), remindTomorrow, "chip"],
        [t("newChat"), startSession, "chip ghost"],
      ]);
      conv.stage = "done";
    });
  }

  // ---------- Check in tomorrow: a reminder in the phone's own calendar ----------
  // No server or notification permission needed, and it works on every phone.
  function reminderTimes() {
    const start = new Date(Date.now() + 24 * 3600 * 1000);
    start.setSeconds(0, 0);
    const end = new Date(start.getTime() + 10 * 60 * 1000);
    const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    return { start: stamp(start), end: stamp(end), now: stamp(new Date()) };
  }

  // A calendar file: Apple Calendar, Outlook, Samsung and most other calendars open it.
  function downloadIcs() {
    const tm = reminderTimes();
    const title = t("calTitle");
    const link = location.origin + "/";
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Saathi//EN", "BEGIN:VEVENT",
      `UID:${Date.now()}@saathi`, `DTSTAMP:${tm.now}`, `DTSTART:${tm.start}`, `DTEND:${tm.end}`,
      `SUMMARY:${title}`, `URL:${link}`, `DESCRIPTION:${link}`,
      "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "saathi-checkin.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast(t("calSaved"));
  }

  function openGoogleCalendar() {
    const tm = reminderTimes();
    const q = new URLSearchParams({ action: "TEMPLATE", text: t("calTitle"), dates: `${tm.start}/${tm.end}`, details: location.origin + "/" });
    window.open(`https://calendar.google.com/calendar/render?${q}`, "_blank", "noopener");
    toast(t("calOpened"));
  }

  // iPhone, iPad and Mac: straight to Apple Calendar. Everyone else picks a calendar.
  function remindTomorrow() {
    const appleLike = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);
    if (appleLike) return downloadIcs();
    actionsRow([
      [t("googleCal"), openGoogleCalendar, "chip"],
      [t("otherCal"), downloadIcs, "chip ghost"],
    ]);
  }

  // ---------- Exercises, any time ----------
  function startExercise(id) {
    if (!conv) startSession();
    if (id === "think_through") return runDecision();
    const tool = E.tool(id, state.lang, pg(), ug());
    if (!tool) return;
    runTool(tool, (chosen) => {
      if (chosen) conv.chosenStep = chosen;
      afterTool(id);
    });
  }

  function openExercises() {
    closeMenu();
    const list = $("exerciseList");
    list.textContent = "";
    Object.keys(NB.tools).forEach((id) => {
      const tool = E.tool(id, state.lang, pg(), ug());
      if (!tool) return;
      const card = button("", "ex-card", () => {
        $("exercises").hidden = true;
        startExercise(id);
      });
      card.append(el("span", "ex-title", tool.title), el("span", "ex-meta", t("minutes", tool.minutes)), el("span", "ex-why", tool.why));
      list.appendChild(card);
    });
    $("exercises").hidden = false;
  }

  // ---------- Companion profile ----------
  function profileCard(id) {
    const p = NB.personas[id];
    const card = el("div", "card profile-card");
    const av = el("div", "mark-slot profile-av");
    setMark(av, "idle", p.tint);
    const info = el("div");
    info.appendChild(el("div", "meta", t("yourCompanion")));
    info.appendChild(el("h3", null, personaName(p)));
    info.appendChild(el("div", "persona-focus", p.focus_label[state.lang]));
    info.appendChild(el("p", "profile-bio", E.fill(p.bio[state.lang], pg(), ug())));
    info.appendChild(el("div", "persona-note", t("notPsych")));
    info.appendChild(button(t("changeCompanion"), "chip ghost small", () => $("personaBtn").click()));
    card.append(av, info);
    msgs().appendChild(card);
    scrollDown();
  }

  // ---------- Safety ----------
  function showCrisis(text) {
    botRow(text || E.fill(NB.crisis.reply[state.lang], pg(), ug()));
    const card = el("div", "card crisis");
    NB.crisis.helplines.forEach((h) => {
      const p = el("p", null, state.lang === "hi" ? h.name_hi : h.name);
      p.appendChild(document.createElement("br"));
      h.numbers.forEach((n) => {
        const a = el("a", null, n);
        a.href = `tel:${n.replace(/[^0-9]/g, "")}`;
        p.appendChild(a);
      });
      card.appendChild(p);
    });
    msgs().appendChild(card);
    scrollDown();
    openUrgent();
    conv.stage = "message";
  }

  function askSafety(text) {
    botRow(text || E.fill(NB.crisis.safety_question[state.lang], pg(), ug()));
    actionsRow([
      [t("safeYes"), () => showCrisis(), "chip danger"],
      [t("safeUnsure"), () => showCrisis(), "chip ghost"],
      [
        t("safeNo"),
        () => {
          botRow(E.fill(NB.crisis.safe_no[state.lang], pg(), ug()));
          conv.stage = "message";
        },
        "chip ghost",
      ],
    ]);
  }

  function openUrgent() {
    $("urgent").hidden = false;
  }

  // ---------- Fix it (user correction) ----------
  function startFix(row) {
    const bubble = row.querySelector(".bubble");
    const wrap = row.querySelector(".user-wrap");
    const old = bubble.textContent;
    wrap.textContent = "";
    const form = el("form", "fix-form");
    const input = el("input", "text-field");
    input.value = old;
    form.appendChild(input);
    form.appendChild(button(t("save"), "chip", () => form.requestSubmit()));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      while (row.nextSibling) row.nextSibling.remove();
      wrap.textContent = "";
      wrap.appendChild(el("div", "bubble", text));
      wrap.appendChild(button(t("fixIt"), "fix-btn", () => startFix(row)));
      if (conv.turns > 0) conv.turns -= 1;
      conv.allUser.pop();
      conv.used.pop();
      handleUser(text, { row });
    });
    wrap.appendChild(form);
    input.focus();
  }

  // =====================================================================
  // Recording: hold to talk (S7) and when things go wrong
  // =====================================================================
  const rec = { active: null, startedAt: 0, timer: null, cancel: false, startX: 0, pending: null };
  const MAX_SEC = 30;

  function micUnavailable(msg) {
    toast(msg || (window.SAATHI_DEMO ? t("previewMic") : t("micDenied")));
    openTyping();
  }

  function levelBars(db) {
    const box = $("levelBars");
    if (box.children.length === 0) for (let i = 0; i < 28; i++) box.appendChild(el("i"));
    const h = Math.max(4, Math.min(34, (db + 70) * 0.75));
    const first = box.firstChild;
    first.style.height = `${h}px`;
    box.appendChild(first);
  }

  function canUnderstandVoice() {
    if (window.SAATHI_DEMO) return true;
    const serverStt = state.health && (state.health.stt || state.health.wispr_enabled);
    return Boolean(serverStt || window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  async function startRecording(e) {
    if (state.busy || rec.active) return;
    stopSpeaking();
    if (!window.VoiceRecorder || !window.VoiceRecorder.supported()) return micUnavailable();
    // No speech to text key and a browser without speech recognition (Safari, Firefox):
    // voice can't be understood here, so say so once and offer typing.
    if (!canUnderstandVoice()) return micUnavailable(t("chromeTip"));
    rec.cancel = false;
    rec.tapMode = false;
    rec.startX = e && e.clientX ? e.clientX : 0;
    rec.startedAt = performance.now();
    rec.pausedMs = 0;
    rec.pausedAt = 0;
    rec.released = false;
    const recorder = new window.VoiceRecorder({
      lang: state.lang,
      onLevel: levelBars,
      onInterim: (txt) => ($("recLive").textContent = txt),
    });
    rec.active = recorder;
    $("holdMic").classList.add("recording");
    try {
      await recorder.start();
    } catch (err) {
      rec.active = null;
      $("holdMic").classList.remove("recording");
      return micUnavailable();
    }
    if (rec.released && performance.now() - rec.startedAt > 800) {
      // The browser asked for mic permission, so the press was lost: no error, just say it's ready.
      recorder.cancel();
      rec.active = null;
      $("holdMic").classList.remove("recording");
      return toast(t("micReady"));
    }
    $("recordBar").hidden = false;
    $("levelBars").textContent = "";
    $("recLive").textContent = "";
    $("recHint").textContent = t("swipeCancel");
    $("recHint").classList.remove("warn");
    $("recCancel").hidden = true;
    $("recordBar").classList.remove("paused");
    setPauseLabel(false);
    setMark($("headerMark"), "listening", persona().tint);
    // Tap to talk: keep listening until the mic is tapped again (or Pause).
    enterTapMode();
    rec.timer = setInterval(() => {
      if (rec.pausedAt) return;
      const sec = activeSeconds();
      const s = Math.floor(sec);
      $("recTimer").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} / 0:30`;
      if (sec >= MAX_SEC - 10 && !rec.cancel) {
        $("recHint").textContent = t("tenLeft");
        $("recHint").classList.add("warn");
      }
      if (sec >= MAX_SEC) finishRecording();
    }, 200);
  }

  // Seconds spent actually listening, not counting pauses.
  function activeSeconds() {
    const now = rec.pausedAt || performance.now();
    return (now - rec.startedAt - (rec.pausedMs || 0)) / 1000;
  }

  function setPauseLabel(paused) {
    const b = $("recPause");
    if (!b) return;
    b.textContent = paused ? t("resumeRec") : t("pauseRec");
    b.setAttribute("aria-pressed", paused ? "true" : "false");
    const s = $("recSend");
    if (s) s.textContent = t("sendRec");
  }

  function togglePause() {
    const recorder = rec.active;
    if (!recorder || !recorder.ctx) return;
    if (rec.pausedAt) {
      rec.pausedMs = (rec.pausedMs || 0) + (performance.now() - rec.pausedAt);
      rec.pausedAt = 0;
      recorder.resume && recorder.resume();
      $("recordBar").classList.remove("paused");
      $("recHint").textContent = t("tapToSend");
      setMark($("headerMark"), "listening", persona().tint);
      setPauseLabel(false);
    } else {
      rec.pausedAt = performance.now();
      recorder.pause && recorder.pause();
      $("recordBar").classList.add("paused");
      $("recHint").textContent = t("pausedRec");
      setMark($("headerMark"), "idle", persona().tint);
      setPauseLabel(true);
    }
  }

  function enterTapMode() {
    rec.tapMode = true;
    rec.released = false;
    $("recHint").textContent = t("tapToSend");
    $("recHint").classList.remove("warn");
    $("recCancel").hidden = false;
  }

  // Finger lifted, or the phone took over the touch (a call banner, a system gesture).
  function releaseMic() {
    if (!rec.active || rec.tapMode) return;
    if (!rec.active.ctx) {
      rec.released = true; // still starting; startRecording decides what to do
      return;
    }
    const held = (performance.now() - rec.startedAt) / 1000;
    if (held < 1.5 && !rec.cancel) return enterTapMode();
    finishRecording();
  }

  function moveRecording(e) {
    if (!rec.active || !e.clientX) return;
    const dx = e.clientX - rec.startX;
    const cancel = dx < -80;
    if (cancel !== rec.cancel) {
      rec.cancel = cancel;
      $("recordBar").classList.toggle("cancelling", cancel);
      $("recHint").textContent = cancel ? t("releaseCancel") : t("swipeCancel");
    }
  }

  async function finishRecording() {
    rec.released = true;
    const recorder = rec.active;
    if (!recorder || !recorder.ctx) return; // still starting; startRecording will call us back
    rec.active = null;
    rec.tapMode = false;
    clearInterval(rec.timer);
    if (rec.pausedAt) {
      rec.pausedMs = (rec.pausedMs || 0) + (performance.now() - rec.pausedAt);
      rec.pausedAt = 0;
    }
    $("recordBar").classList.remove("paused");
    $("holdMic").classList.remove("recording");
    $("recordBar").hidden = true;
    $("recordBar").classList.remove("cancelling");
    setMark($("headerMark"), "idle", persona().tint);
    const duration = activeSeconds();
    if (rec.cancel) {
      recorder.cancel();
      return toast(t("cancelled"));
    }
    if (duration < 1.5) {
      recorder.cancel();
      return toast(t("tapShort"));
    }
    const result = await recorder.stop();
    processNote(result);
  }

  async function sendToWispr(wav, attempts = 3) {
    let lastErr = null;
    for (let i = 0; i < attempts; i++) {
      try {
        const res = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audio_b64: wav, lang: state.lang }),
        });
        if (res.status === 503 || res.status === 502 || res.status === 413) return { fallback: true };
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 800 * (i + 1)));
      }
    }
    return { network: true, error: lastErr };
  }

  function failed(message) {
    conv.failStreak += 1;
    if (conv.failStreak >= 2) {
      sysRow(message);
      openTyping();
      toast(t("typeEasier"));
      return;
    }
    sysRow(message, [
      [t("retry"), () => toast(t("holdToTalk")), "chip"],
      [t("typeInstead"), openTyping, "chip ghost"],
    ]);
  }

  async function processNote(r) {
    if (!conv) startSession();
    // Silence or crying (speech in under 20% of the note): not an error.
    if (r.loudDb < -55 || (r.speechFraction < 0.2 && !r.browserText)) {
      conv.silences = (conv.silences || 0) + 1;
      if (conv.silences >= 2) {
        // Same line twice feels robotic: the mic may be blocked, so offer typing.
        sysRow(t("micQuiet"), [[t("typeInstead"), openTyping, "chip"]]);
        return;
      }
      botRow(t("silence"));
      actionsRow([[t("breatheTogether"), () => runTool(E.tool("breathing", state.lang, pg(), ug()), () => botRow(E.line("tool_done", state.lang, pg(), ug()), { mark: "calm" })), "chip"]]);
      return;
    }
    // Whisper: average speaking level below -40 dBFS and nothing understood.
    if (r.avgVoicedDb < -40 && !r.browserText) return failed(t("whisper"));

    let text = "";
    let usedWispr = false;
    if ((state.health.stt || state.health.wispr_enabled) && !window.SAATHI_DEMO) {
      const typing = typingRow("transcribe");
      const out = await sendToWispr(r.wav());
      typing.remove();
      if (out.network) {
        // Network drop: keep the audio, offer to send again.
        rec.pending = r;
        const fallbackText = r.browserText;
        const buttons = [[t("sendAgain"), () => processNote(rec.pending), "chip"]];
        if (fallbackText) buttons.push([t("useAnyway"), () => handleUser(fallbackText), "chip ghost"]);
        sysRow(t("netFail"), buttons);
        return;
      }
      if (!out.fallback && out.text) {
        text = out.text;
        usedWispr = true;
        if (out.detected_language && !["hi", "en", "ur"].includes(out.detected_language)) toast(t("otherLang"));
      }
    }
    if (!text) text = r.browserText;
    if (!text) return failed(r.noiseFloorDb > -35 ? t("noisy") : fillT("notHeard"));

    // Noisy: low confidence from the browser recogniser, or loud background.
    const lowConfidence = !usedWispr && r.browserConfidence !== null && r.browserConfidence < 0.6;
    if (lowConfidence || r.noiseFloorDb > -30) {
      conv.failStreak += 1;
      const row = sysRow(`${t("noisy")}  "${text}"`, [
        [t("useAnyway"), () => handleUser(text), "chip"],
        [t("retry"), () => toast(t("holdToTalk")), "chip ghost"],
        [t("typeInstead"), openTyping, "chip ghost"],
      ]);
      row.classList.add("noisy");
      if (conv.failStreak >= 2) openTyping(text);
      return;
    }
    conv.failStreak = 0;
    conv.silences = 0;
    handleUser(text);
  }

  // ---------- Typing ----------
  function openTyping(prefill) {
    if (typeof prefill === "string") $("input").value = prefill;
    syncComposer();
    $("input").focus();
  }
  function closeTyping() {}
  // WhatsApp style: the mic turns into a send button while there is text.
  function syncComposer() {
    const has = $("input").value.trim().length > 0;
    $("sendBtn").hidden = !has;
    $("holdMic").hidden = has;
  }

  // =====================================================================
  // Exercises (S12)
  // =====================================================================
  // Hold a small mic to speak into a text box (Wispr Flow if set, else the browser).
  function dictateButton(onText) {
    const b = el("button", "dictate-btn");
    b.type = "button";
    b.setAttribute("aria-label", t("holdToDictate"));
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z"/></svg>';
    b.appendChild(el("span", null, t("holdToDictate")));
    let recorder = null;
    let started = 0;
    const start = async (e) => {
      e.preventDefault();
      if (recorder) return;
      if (!window.VoiceRecorder || !window.VoiceRecorder.supported()) return micUnavailable();
      if (!canUnderstandVoice()) return micUnavailable(t("chromeTip"));
      try {
        b.setPointerCapture(e.pointerId);
      } catch (_) {}
      stopSpeaking();
      recorder = new window.VoiceRecorder({ lang: state.lang, onInterim: () => {} });
      started = performance.now();
      b.classList.add("recording");
      try {
        await recorder.start();
      } catch (_) {
        recorder = null;
        b.classList.remove("recording");
        return micUnavailable();
      }
    };
    const stop = async () => {
      const r = recorder;
      if (!r) return;
      recorder = null;
      b.classList.remove("recording");
      if (!r.ctx) return;
      if ((performance.now() - started) / 1000 < 1.2) {
        r.cancel();
        return toast(t("tapShort"));
      }
      const result = await r.stop();
      let text = "";
      if ((state.health.stt || state.health.wispr_enabled) && !window.SAATHI_DEMO) {
        const out = await sendToWispr(result.wav(), 1);
        if (out && out.text) text = out.text;
      }
      text = text || result.browserText;
      if (!text) return toast(fillT("notHeard"));
      onText(text);
    };
    // Tap to start, tap again to stop (no holding).
    b.addEventListener("pointerdown", (e) => (recorder ? stop() : start(e)));
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    return b;
  }

  // Calming sounds, made in the browser (no audio files): a soft drone, and a tone that rises and falls with the breath.
  const calm = (() => {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    let master = null;
    let nodes = [];
    function ensure() {
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0;
        const soft = ctx.createBiquadFilter();
        soft.type = "lowpass";
        soft.frequency.value = 2000;
        master.connect(soft);
        soft.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function ramp(to, secs) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(to, now + secs);
    }
    function stop(fade = 0.8) {
      if (!ctx) return;
      ramp(0, fade);
      const old = nodes;
      nodes = [];
      setTimeout(() => old.forEach((o) => { try { o.stop(); } catch (_) {} }), fade * 1000 + 120);
    }
    function osc(hz, level) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = hz;
      const g = ctx.createGain();
      g.gain.value = level;
      o.connect(g);
      g.connect(master);
      o.start();
      nodes.push(o);
      return o;
    }
    function drone(hz) {
      if (!ensure()) return false;
      stop(0.05);
      // Phone speakers can't play very low notes, so the deep hum also carries its upper harmonics.
      if (hz > 300) {
        osc(hz, 0.5);
        osc(hz / 2, 0.35);
      } else {
        osc(hz, 0.4);
        osc(hz * 2, 0.4);
        osc(hz * 3, 0.2);
        osc(hz * 4, 0.12);
      }
      // A steady, comfortable level: a 2-second fade in, then no dips.
      ramp(0.32, 2);
      return true;
    }
    function breathStart() {
      if (!ensure()) return false;
      stop(0.05);
      osc(196, 0.55);
      osc(294, 0.2);
      return true;
    }
    function breathPhase(phase, secs) {
      if (!ctx || !nodes.length) return;
      const now = ctx.currentTime;
      const base = phase === "in" ? 262 : phase === "out" ? 196 : null;
      nodes.forEach((o, i) => {
        o.frequency.cancelScheduledValues(now);
        o.frequency.setValueAtTime(o.frequency.value, now);
        if (base) o.frequency.linearRampToValueAtTime(base * (i === 0 ? 1 : 1.5), now + secs);
      });
      ramp(phase === "out" ? 0.16 : 0.3, secs);
    }
    return { drone, stop, breathStart, breathPhase };
  })();

  let runnerTimer = null;
  function ring(progress, label) {
    const r = 54;
    const c = 2 * Math.PI * r;
    return `<svg class="ring" viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="${r}" class="ring-bg"/><circle cx="64" cy="64" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - progress)}"/><text x="64" y="72" text-anchor="middle" class="ring-text">${label}</text></svg>`;
  }

  function runTool(tool, onDone) {
    const box = $("runner");
    const body = $("runnerBody");
    const next = $("runnerNext");
    $("runnerKicker").textContent = `${t("exercise")} · ${t("minutes", tool.minutes)}`;
    $("runnerTitle").textContent = tool.title;
    $("runnerWhy").textContent = `${t("why")} ${tool.why}`;
    body.textContent = "";
    next.hidden = false;
    box.hidden = false;
    clearInterval(runnerTimer);
    // Fetch the spoken steps now, so the voice keeps pace with the exercise.
    prefetchVoice([...(tool.steps || []), ...((tool.plan || []).map((p) => p[0]))]);
    // A gentle progress line across the top, paced to the exercise's minutes.
    const began = Date.now();
    const total = Math.max(0.5, tool.minutes || 3) * 60000;
    $("runnerBar").style.width = "4%";
    clearInterval(runTool.bar);
    runTool.bar = setInterval(() => ($("runnerBar").style.width = `${Math.min(95, 4 + ((Date.now() - began) / total) * 91)}%`), 1000);
    let finished = false;
    const finish = (completed, data) => {
      if (finished) return;
      finished = true;
      clearInterval(runTool.bar);
      $("runnerBar").style.width = "100%";
      clearInterval(runnerTimer);
      stopSpeaking();
      calm.stop();
      box.hidden = true;
      next.disabled = false;
      if (completed && onDone) onDone(data);
    };
    $("runnerClose").onclick = () => finish(false);

    // ---- Breathing (with a growing and shrinking circle) ----
    if (tool.kind === "breathing") {
      const ol = el("ol", "step-list");
      tool.steps.forEach((st) => ol.appendChild(el("li", null, st)));
      body.appendChild(ol);
      next.textContent = t("start");
      next.onclick = () => {
        body.textContent = "";
        const circle = el("div", "breath-circle");
        const mark = el("div", "mark-slot breath-mark");
        setMark(mark, "calm", persona().tint);
        circle.appendChild(mark);
        const phase = el("p", "breath-phase");
        const round = el("p", "muted");
        body.append(circle, phase, round);
        const plan = tool.plan;
        let cycle = 1;
        let step = 0;
        let left = plan[0][1];
        const show = () => {
          phase.textContent = `${plan[step][0]} · ${left}`;
          round.textContent = t("round", cycle, tool.cycles);
          circle.className = `breath-circle ${plan[step][2]}`;
          circle.style.transitionDuration = `${plan[step][1]}s`;
        };
        // With music, the tone guides the breath; the voice only speaks in the first round.
        const music = tool.music && calm.breathStart();
        const cue = () => {
          if (music) calm.breathPhase(plan[step][2], plan[step][1]);
          if (!music || cycle === 1) speak(plan[step][0]);
        };
        show();
        cue();
        runnerTimer = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            step += 1;
            if (step >= plan.length) {
              step = 0;
              cycle += 1;
              if (cycle > tool.cycles) return finish(true);
            }
            left = plan[step][1];
            cue();
          }
          show();
        }, 1000);
        next.textContent = t("done");
        next.onclick = () => finish(true);
      };
      return;
    }

    // ---- Guided steps with a timer ring that moves on by itself ----
    if (tool.kind === "guided") {
      let i = 0;
      let left = 0;
      let paused = false;
      const counter = el("p", "muted");
      const ringBox = el("div", "ring-box");
      const stepText = el("p", "step-big");
      const controls = el("div", "actions center");
      const pauseBtn = button(t("pause"), "chip ghost small", () => {
        paused = !paused;
        pauseBtn.textContent = paused ? t("resume") : t("pause");
      });
      const skipBtn = button(t("next"), "chip ghost small", () => goTo(i + 1));
      controls.append(pauseBtn, skipBtn);
      body.append(counter, ringBox, stepText, controls);
      const secs = tool.seconds || tool.steps.map(() => 12);
      const render = () => {
        ringBox.innerHTML = ring(1 - left / secs[i], String(left));
      };
      const goTo = (n) => {
        if (n >= tool.steps.length) return finish(true);
        i = n;
        left = secs[i];
        counter.textContent = `${i + 1} / ${tool.steps.length}`;
        stepText.textContent = tool.steps[i];
        speak(tool.steps[i]);
        render();
      };
      next.textContent = t("start");
      next.onclick = () => {
        next.textContent = t("done");
        next.onclick = () => finish(true);
        goTo(0);
        runnerTimer = setInterval(() => {
          if (paused) return;
          left -= 1;
          if (left <= 0) goTo(i + 1);
          else render();
        }, 1000);
      };
      stepText.textContent = tool.steps[0];
      counter.textContent = `1 / ${tool.steps.length}`;
      ringBox.innerHTML = ring(0, String(secs[0]));
      return;
    }

    // ---- 5-4-3-2-1: tap a dot for each thing you notice ----
    if (tool.kind === "count") {
      let i = 0;
      const prompt = el("p", "step-big");
      const dots = el("div", "count-dots");
      const hint = el("p", "muted", t("tapEach"));
      body.append(prompt, dots, hint);
      const render = () => {
        prompt.textContent = tool.steps[i];
        speak(tool.steps[i]);
        dots.textContent = "";
        let tapped = 0;
        for (let k = 0; k < tool.counts[i]; k++) {
          const d = button(String(k + 1), "count-dot", () => {
            if (d.classList.contains("on")) return;
            d.classList.add("on");
            tapped += 1;
            if (tapped === tool.counts[i]) setTimeout(() => (i < tool.steps.length - 1 ? (i++, render()) : finish(true)), 500);
          });
          dots.appendChild(d);
        }
        next.textContent = i < tool.steps.length - 1 ? t("next") : t("done");
      };
      next.onclick = () => (i < tool.steps.length - 1 ? (i++, render()) : finish(true));
      render();
      return;
    }

    // ---- Thought clouds: write a thought, let it float away ----
    if (tool.kind === "clouds") {
      const sky = el("div", "sky");
      const ol = el("ol", "step-list small");
      tool.steps.forEach((st) => ol.appendChild(el("li", null, st)));
      const row = el("form", "cloud-form");
      const input = el("input", "text-field");
      input.placeholder = t("cloudPlaceholder");
      input.maxLength = 60;
      const go = el("button", "chip", t("letFloat"));
      go.type = "submit";
      row.append(input, go);
      const countP = el("p", "muted");
      let n = 0;
      row.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        const cloud = el("div", "cloud", text);
        cloud.style.left = `${10 + Math.random() * 50}%`;
        sky.appendChild(cloud);
        setTimeout(() => cloud.classList.add("float"), 50);
        setTimeout(() => cloud.remove(), 7000);
        input.value = "";
        n += 1;
        countP.textContent = t("cloudsLet", n);
        input.focus();
      });
      body.append(ol, sky, row, countP);
      next.textContent = t("done");
      next.onclick = () => finish(true);
      return;
    }

    // ---- Calming sound: a soft drone with a timer ----
    if (tool.kind === "tone") {
      const ol = el("ol", "step-list small");
      tool.steps.forEach((st) => ol.appendChild(el("li", null, st)));
      const sounds = tool.sounds || [{ hz: 110, label: "Hum" }];
      let chosen = 0;
      let playing = false;
      const pick = el("div", "chips sound-pick");
      const btns = sounds.map((s, i) =>
        button(s.label, `chip${i === 0 ? " selected" : ""}`, () => {
          chosen = i;
          btns.forEach((b, j) => b.classList.toggle("selected", j === i));
          if (playing) calm.drone(sounds[i].hz);
        })
      );
      pick.append(...btns);
      const orb = el("div", "tone-orb");
      const clock = el("p", "breath-phase");
      let left = Math.round(Math.max(0.25, tool.minutes || 0.75) * 60);
      const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      clock.textContent = fmt(left);
      body.append(ol, pick, orb, clock);
      next.textContent = t("playSound");
      next.onclick = () => {
        if (playing) return finish(true);
        stopSpeaking();
        if (!calm.drone(sounds[chosen].hz)) return toast(t("noSound"));
        playing = true;
        orb.classList.add("playing");
        next.textContent = t("done");
        runnerTimer = setInterval(() => {
          left -= 1;
          clock.textContent = fmt(Math.max(0, left));
          if (left === 3) calm.stop(3); // a gentle fade at the very end
          if (left <= 0) finish(true);
        }, 1000);
      };
      return;
    }

    // ---- Shrink the worry: say or type it, then watch it get smaller with each breath ----
    if (tool.kind === "shrink") {
      const ol = el("ol", "step-list small");
      tool.steps.forEach((st) => ol.appendChild(el("li", null, st)));
      const stage = el("div", "shrink-stage");
      const hint = el("p", "breath-phase");
      const row = el("form", "cloud-form");
      const input = el("input", "text-field");
      input.placeholder = t("shrinkPlaceholder");
      input.maxLength = 80;
      const go = el("button", "chip", t("shrinkIt"));
      go.type = "submit";
      const countP = el("p", "muted");
      const timer = el("p", "shrink-timer");
      const again = button(t("shrinkAnother"), "chip", () => {
        again.hidden = true;
        stage.textContent = "";
        hint.textContent = "";
        timer.textContent = "";
        row.hidden = false;
        input.focus();
      });
      again.hidden = true;
      let n = 0;
      let busy = false;
      const ROUND = 30; // seconds for one worry to shrink away
      const submit = () => {
        const text = input.value.trim();
        if (!text || busy) return;
        busy = true;
        input.value = "";
        row.hidden = true;
        again.hidden = true;
        stage.textContent = "";
        const word = el("div", "shrink-word", text);
        stage.appendChild(word);
        const prompts = t("shrinkSteps");
        const every = ROUND / prompts.length;
        let left = ROUND;
        timer.textContent = `0:${String(left).padStart(2, "0")}`;
        hint.textContent = prompts[0];
        speak(prompts[0]);
        requestAnimationFrame(() => requestAnimationFrame(() => word.classList.add("shrinking")));
        clearInterval(runTool.bar);
        clearInterval(runnerTimer);
        $("runnerBar").style.width = "0%";
        runnerTimer = setInterval(() => {
          left -= 1;
          timer.textContent = `0:${String(Math.max(0, left)).padStart(2, "0")}`;
          $("runnerBar").style.width = `${((ROUND - left) / ROUND) * 100}%`;
          const i = Math.floor((ROUND - left) / every);
          if (left > 0 && (ROUND - left) % every === 0 && prompts[i]) {
            hint.textContent = prompts[i];
            speak(prompts[i]);
          }
          if (left > 0) return;
          clearInterval(runnerTimer);
          busy = false;
          stage.textContent = "";
          timer.textContent = "";
          n += 1;
          countP.textContent = t("shrunk", n);
          hint.textContent = t("shrinkAfter");
          speak(t("shrinkAfter"));
          again.hidden = false;
        }, 1000);
      };
      const mic = dictateButton((text) => {
        input.value = text;
        submit();
      });
      row.append(input, mic, go);
      row.addEventListener("submit", (e) => {
        e.preventDefault();
        submit();
      });
      body.append(ol, stage, timer, hint, row, again, countP);
      next.textContent = t("done");
      next.onclick = () => finish(true);
      return;
    }

    // ---- Choose one small pleasant thing (added to small steps) ----
    if (tool.kind === "choose") {
      body.appendChild(el("p", "step-big small", tool.steps[0]));
      const grid = el("div", "option-grid");
      let picked = null;
      tool.options.forEach((opt) => {
        const b = button(opt, "option", () => {
          grid.querySelectorAll(".option").forEach((x) => x.classList.remove("selected"));
          b.classList.add("selected");
          picked = opt;
          next.disabled = false;
        });
        grid.appendChild(b);
      });
      body.appendChild(grid);
      next.textContent = t("addStep");
      next.disabled = true;
      next.onclick = () => {
        if (!picked) return;
        addStep(picked);
        finish(true, picked);
      };
      return;
    }

    // ---- Sort worries: in my hands / not in my hands, then pick one as tomorrow's step ----
    if (tool.kind === "sort") {
      const placed = new Map();
      const intro = el("p", "step-big small", tool.steps[0]);
      const list = el("div", "sort-list");
      const counts = el("div", "sort-counts");
      const addRow = el("form", "cloud-form");
      const addInput = el("input", "text-field");
      addInput.placeholder = t("addWorry");
      addInput.maxLength = 60;
      const addBtn = el("button", "chip small", t("add"));
      addBtn.type = "submit";
      addRow.append(addInput, addBtn);
      const renderCounts = () => {
        const mine = [...placed.values()].filter((v) => v === 0).length;
        const notMine = [...placed.values()].filter((v) => v === 1).length;
        counts.textContent = `${tool.labels[0]}: ${mine} · ${tool.labels[1]}: ${notMine}`;
        next.disabled = placed.size < list.children.length;
      };
      const addItem = (text) => {
        const row = el("div", "sort-row");
        row.appendChild(el("span", "sort-text", text));
        const btns = el("div", "sort-btns");
        tool.labels.forEach((lab, idx) => {
          const b = button(lab, `sort-btn ${idx === 0 ? "mine" : "not"}`, () => {
            placed.set(text, idx);
            btns.querySelectorAll("button").forEach((x) => x.classList.remove("on"));
            b.classList.add("on");
            row.classList.toggle("is-mine", idx === 0);
            row.classList.toggle("is-not", idx === 1);
            renderCounts();
          });
          btns.appendChild(b);
        });
        row.appendChild(btns);
        list.appendChild(row);
        renderCounts();
      };
      tool.items.forEach(addItem);
      addRow.addEventListener("submit", (e) => {
        e.preventDefault();
        const v = addInput.value.trim();
        if (!v) return;
        addItem(v);
        addInput.value = "";
      });
      body.append(intro, list, addRow, counts);
      next.textContent = t("next");
      next.disabled = true;
      next.onclick = () => {
        const mine = [...placed.entries()].filter(([, v]) => v === 0).map(([k]) => k);
        if (!mine.length) return finish(true);
        body.textContent = "";
        body.appendChild(el("p", "step-big small", tool.steps[1]));
        const grid = el("div", "option-grid");
        let picked = null;
        mine.forEach((m) => {
          const b = button(m, "option", () => {
            grid.querySelectorAll(".option").forEach((x) => x.classList.remove("selected"));
            b.classList.add("selected");
            picked = m;
            next.disabled = false;
          });
          grid.appendChild(b);
        });
        body.appendChild(grid);
        next.textContent = t("addStep");
        next.disabled = true;
        next.onclick = () => {
          if (!picked) return;
          addStep(picked);
          finish(true, picked);
        };
      };
      return;
    }

    // ---- Writing prompts, with tappable examples ----
    const answers = [];
    if (tool.examples && tool.examples.length) {
      const ex = el("div", "examples");
      ex.appendChild(el("span", "muted", t("tapExample")));
      tool.examples.forEach((x) =>
        ex.appendChild(
          button(x, "chip small", () => {
            const target = answers.find((a) => a.dataset.focused === "1") || answers[Math.min(1, answers.length - 1)] || answers[0];
            target.value = target.value ? `${target.value} ${x}` : x;
            target.focus();
          })
        )
      );
      body.appendChild(ex);
    }
    const sayAt = tool.say_steps || [];
    tool.steps.forEach((prompt, idx) => {
      const lab = el("label", "write-label", prompt);
      if (sayAt.includes(idx)) {
        // A speaking step: practise saying it aloud, no typing.
        const result = el("p", "said-it");
        result.hidden = true;
        const mic = dictateButton((text) => {
          result.textContent = `${t("saidIt")} "${text}"`;
          result.hidden = false;
        });
        mic.classList.add("big");
        body.append(lab, mic, result);
        return;
      }
      const ta = el("textarea", "write-area");
      ta.rows = 2;
      ta.placeholder = t("writeHere");
      ta.addEventListener("focus", () => {
        answers.forEach((a) => (a.dataset.focused = "0"));
        ta.dataset.focused = "1";
      });
      answers.push(ta);
      const wrap = el("div", "write-wrap");
      wrap.append(ta, dictateButton((text) => (ta.value = ta.value ? `${ta.value} ${text}` : text)));
      body.append(lab, wrap);
    });
    next.textContent = t("done");
    next.onclick = () => {
      const entry = { date: new Date().toISOString(), tool: tool.id, answers: answers.map((a) => a.value) };
      const journal = store.get("saathi.journal", []);
      journal.push(entry);
      store.set("saathi.journal", journal.slice(-50));
      finish(true);
    };
  }

  // =====================================================================
  // Small steps tab
  // =====================================================================
  const dayKey = (d) => {
    const x = d || new Date();
    return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;
  };

  function saveSteps() {
    store.set("saathi.steps", state.steps);
    store.set("saathi.doneDays", state.doneDays);
  }

  function addStep(text) {
    if (state.steps.some((s) => s.text === text && !s.done)) return;
    state.steps.unshift({ uid: `s-${Date.now()}`, text, done: false, remindAt: null });
    saveSteps();
    renderSteps();
    if (isMobile()) toast(`${t("added")} · ${t("tabSteps")}`);
  }

  function streakCount() {
    const days = new Set(state.doneDays);
    let count = 0;
    const d = new Date();
    if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
    while (days.has(dayKey(d))) {
      count += 1;
      d.setDate(d.getDate() - 1);
    }
    return count;
  }

  let celebrateTimer = null;
  function toggleDone(item) {
    item.done = !item.done;
    if (item.done) {
      item.remindAt = null;
      if (!state.doneDays.includes(dayKey())) state.doneDays.push(dayKey());
      $("celebrateText").textContent = t("celebrate");
      $("celebrate").hidden = false;
      setMark($("celebrateMark"), "calm", persona().tint);
      setMark($("headerMark"), "calm", persona().tint);
      clearTimeout(celebrateTimer);
      celebrateTimer = setTimeout(() => {
        $("celebrate").hidden = true;
        setMark($("headerMark"), "idle", persona().tint);
      }, 6000);
    }
    saveSteps();
    renderSteps();
  }

  function setReminder(item, minutes) {
    item.remindAt = Date.now() + minutes * 60 * 1000;
    saveSteps();
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
    renderSteps();
  }

  function checkReminders() {
    const now = Date.now();
    let changed = false;
    state.steps.forEach((item) => {
      if (item.remindAt && !item.done && item.remindAt <= now) {
        item.remindAt = null;
        changed = true;
        const msg = t("reminderToast", item.text);
        toast(msg);
        speak(msg);
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            new Notification("Saathi", { body: msg, icon: "/favicon.svg" });
          } catch (_) {}
        }
      }
    });
    if (changed) {
      saveSteps();
      renderSteps();
    }
  }

  function renderSteps() {
    const list = $("stepsList");
    list.textContent = "";
    $("stepsEmpty").hidden = state.steps.length > 0;
    const pending = state.steps.filter((s) => !s.done).length;
    $("stepsBadge").textContent = String(pending);
    $("stepsBadge").hidden = pending === 0;
    $("menuDot").hidden = pending === 0;
    const streak = streakCount();
    $("streak").textContent = streak > 0 ? t("streak", streak) : "";
    state.steps.forEach((item) => {
      const li = el("li", `hw-item${item.done ? " done" : ""}`);
      const row = el("label", "hw-row");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = item.done;
      box.addEventListener("change", () => toggleDone(item));
      row.append(box, el("div", "hw-title", item.text));
      li.appendChild(row);
      const actions = el("div", "hw-actions");
      if (!item.done) {
        if (item.remindAt) actions.appendChild(el("button", "reminder-set", t("reminderSet")));
        else {
          actions.appendChild(button(t("remind"), null, () => setReminder(item, 60)));
          actions.appendChild(button(t("remindDemo"), null, () => setReminder(item, 1)));
        }
      }
      actions.appendChild(
        button(t("remove"), null, () => {
          state.steps = state.steps.filter((s) => s.uid !== item.uid);
          saveSteps();
          renderSteps();
        })
      );
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  // =====================================================================
  // Onboarding (S1 to S5)
  // =====================================================================
  function showStep(name) {
    $("onboard").hidden = false;
    $("onboard")
      .querySelectorAll(".ob-step")
      .forEach((s) => (s.hidden = s.dataset.step !== name));
    $("onboard").dataset.step = name;
    $("onboard").scrollTop = 0;
  }

  function chipGroup(container, items, selected, onPick) {
    container.textContent = "";
    items.forEach(([value, label]) => {
      const b = button(label, `chip${selected === value ? " selected" : ""}`, () => {
        container.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected"));
        b.classList.add("selected");
        onPick(value);
      });
      container.appendChild(b);
    });
  }

  function renderAbout() {
    const box = $("genderChips");
    box.textContent = "";
    t("genders").forEach(([value, label]) => {
      const b = el("button", `choice${draft.gender === value ? " on" : ""}`);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(draft.gender === value));
      b.append(el("span", null, label), el("i", "radio-dot"));
      b.addEventListener("click", () => {
        draft.gender = value;
        $("aboutError").hidden = true;
        renderAbout();
      });
      box.appendChild(b);
    });
    $("adultCheck").checked = Boolean(draft.adult);
  }


  const TOPIC_ICONS = {
    love: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    family: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
    studies: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/><path d="M9 8h6"/>',
    stress: '<path d="M17.5 19H8a5 5 0 1 1 1.2-9.9A6 6 0 0 1 20.5 12a3.5 3.5 0 0 1-3 7z"/>',
  };
  const icon = (paths) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

  function renderTopics() {
    const box = $("topicChips");
    box.textContent = "";
    draft.topics = draft.topics || [];
    NB.topics.forEach((tp, i) => {
      const on = draft.topics.includes(tp.id);
      const b = el("button", `topic-tile${on ? " on" : ""}${i === NB.topics.length - 1 && NB.topics.length % 2 ? " wide" : ""}`);
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      const ic = el("span", "topic-icon");
      ic.innerHTML = icon(TOPIC_ICONS[tp.id] || TOPIC_ICONS.stress);
      const txt = el("span", "topic-text");
      txt.append(el("span", "topic-label", tp.label[state.lang]));
      if (tp.sub) txt.append(el("span", "topic-sub", tp.sub[state.lang]));
      b.append(ic, txt);
      b.addEventListener("click", () => {
        if (draft.topics.includes(tp.id)) draft.topics = draft.topics.filter((x) => x !== tp.id);
        else draft.topics.push(tp.id);
        $("topicError").hidden = true;
        renderTopics();
      });
      box.appendChild(b);
    });
  }

  // Pick the companion whose focus covers the most selected issues.
  // Two companions per gender (each has a female and a male name).
  const personaChoices = () => (NB.persona_choices || Object.keys(NB.personas)).filter((id) => NB.personas[id]);

  function bestPersona(topics) {
    const ids = personaChoices();
    let best = ids[ids.length - 1];
    let bestScore = -1;
    ids.forEach((id, i) => {
      const focus = NB.personas[id].focus;
      const score = topics.reduce((n, tpc) => n + (focus.includes(tpc) ? 10 - topics.indexOf(tpc) : 0), 0) - i * 0.01;
      if (score > bestScore) {
        best = id;
        bestScore = score;
      }
    });
    return best;
  }

  function confirmTopics() {
    if (!draft.topics || !draft.topics.length) {
      $("topicError").textContent = t("needTopic");
      $("topicError").hidden = false;
      return;
    }
    const specific = draft.topics.filter((x) => x !== "general");
    draft.topic = specific[0] || "general";
    // Their own screen: two companions, the best match for their topics first.
    draft.suggested = bestPersona(specific.length ? specific : ["general"]);
    draft.showAll = false;
    draft.listGender = null;
    renderPersonas();
    showStep("persona");
  }

  function rankedPersonas(topic) {
    const ids = personaChoices();
    return ids
      .map((id, i) => ({ id, score: (id === draft.suggested ? 100 : 0) + (NB.personas[id].focus.includes(topic) ? 10 : 0) - i }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);
  }

  function renderPersonas() {
    const list = $("personaList");
    list.textContent = "";
    const ids = rankedPersonas(draft.topic || "general");
    if (!draft.picked || !ids.includes(draft.picked)) draft.picked = ids[0];
    // From the menu, show every companion in both voices; during set-up, only the matching voice.
    const first = draft.listGender || draft.personaGender;
    const entries = draft.showAll
      ? [...ids.map((id) => [id, first]), ...ids.map((id) => [id, first === "f" ? "m" : "f"])]
      : ids.map((id) => [id, draft.personaGender]);
    entries.forEach(([id, g], idx) => {
      const p = NB.personas[id];
      const on = draft.picked === id && draft.personaGender === g;
      const card = el("div", `persona-card${on ? " on" : ""}`);
      card.setAttribute("role", "radio");
      card.setAttribute("aria-checked", String(on));
      card.tabIndex = 0;
      const pick = () => {
        draft.picked = id;
        draft.personaGender = g;
        renderPersonas();
      };
      card.addEventListener("click", pick);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick();
        }
      });
      const head = el("div", "persona-head");
      const av = el("div", "mark-slot persona-av");
      av.dataset.tint = p.tint;
      setMark(av, "idle", p.tint);
      const who = el("div", "persona-who");
      const nameLine = el("div", "persona-name", personaName(p, g));
      if (idx === 0) nameLine.appendChild(el("span", "tag", t("suggested")));
      who.append(nameLine, el("div", "persona-focus", p.focus_label[state.lang]));
      head.append(av, who);
      const hear = button(t("hearVoice"), "chip small hear-btn", (e) => {
        if (e) e.stopPropagation();
        stopSpeaking();
        speak(E.line("voice_sample", state.lang, g, ug(), { name: personaName(p, g) }), g);
      });
      card.append(head, el("p", "profile-bio", E.fill(p.bio[state.lang], g, ug())), hear);
      list.appendChild(card);
    });
    $("personaStart").textContent = fillT("startWith", { name: personaName(NB.personas[draft.picked], draft.personaGender) });
  }

  function choosePersona(id, auto) {
    const p = state.profile || {};
    state.profile = {
      ...p,
      name: draft.name || p.name || "",
      age: draft.age || p.age,
      gender: draft.gender || p.gender || "neutral",
      topic: draft.topic || p.topic || "general",
      topics: draft.topics && draft.topics.length ? draft.topics : p.topics || [],
      persona: id,
      personaGender: draft.personaGender,
      remember: p.remember !== undefined && !draft.fresh ? p.remember : true,
      lang: state.lang,
    };
    store.set("saathi.profile", state.profile);
    $("onboard").hidden = true;
    draft.fresh = false;
    startSession();
  }

  function setupOnboarding() {
    document.querySelectorAll("[data-lang-choice]").forEach((b) =>
      b.addEventListener("click", () => {
        state.lang = b.dataset.langChoice;
        store.set("saathi.lang", state.lang);
        applyLanguage();
        renderAbout();
        showStep("about");
      })
    );
    $("readMore").addEventListener("click", () => showStep("consent"));
    $("consentYes").addEventListener("click", () => showStep("welcome"));
    document.querySelectorAll("[data-back]").forEach((b) =>
      b.addEventListener("click", () => {
        const to = b.dataset.back;
        // From the companion screen opened inside a chat, "back" returns to the chat.
        if (to === "topic" && !draft.fresh) return ($("onboard").hidden = true);
        if (to === "about") renderAbout();
        if (to === "topic") renderTopics();
        showStep(to);
      })
    );
    $("adultCheck").addEventListener("change", () => {
      draft.adult = $("adultCheck").checked;
      $("aboutError").hidden = true;
    });
    $("aboutConfirm").addEventListener("click", () => {
      if (!draft.gender) {
        $("aboutError").textContent = t("needGender");
        $("aboutError").hidden = false;
        return;
      }
      if (!$("adultCheck").checked) return showStep("under18");
      draft.adult = true;
      draft.age = "18+";
      draft.name = "";
      // The companion matches the person's gender; female when they'd rather not say.
      draft.personaGender = draft.gender === "man" ? "m" : "f";
      renderTopics();
      showStep("topic");
    });
    $("topicContinue").addEventListener("click", confirmTopics);
    $("personaStart").addEventListener("click", () => choosePersona(draft.picked, Boolean(draft.fresh)));
  }

  function startOnboarding() {
    draft.fresh = true;
    setMark(document.querySelector('[data-step="welcome"] .mark-slot'), "idle");
    showStep("welcome");
  }

  // =====================================================================
  // Header, language, notices, tabs
  // =====================================================================
  function renderHeader() {
    const p = persona();
    $("personaName").textContent = state.profile ? personaName(p) : "Saathi";
    $("headerMark").dataset.tint = p.tint;
    setMark($("headerMark"), "idle", state.profile ? p.tint : undefined);
  }

  function showNotice(text) {
    $("notice").textContent = text || "";
    $("notice").hidden = !text;
  }

  // ---------- Settings menu (⋮) ----------
  function segment(box, items, current, onPick) {
    box.textContent = "";
    items.forEach(([value, label]) => {
      const on = value === current;
      const b = el("button", `seg4-btn${on ? " on" : ""}`, label);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(on));
      b.addEventListener("click", () => onPick(value));
      box.appendChild(b);
    });
  }

  function renderMenu() {
    $("voiceToggle").checked = state.voice;
    $("speedBlock").hidden = !state.voice;
    segment($("speedSeg"), [0.75, 1, 1.25, 1.5].map((v) => [v, `${v}×`]), state.speed, (v) => {
      state.speed = v;
      store.set("saathi.speed", v);
      if (currentAudio) currentAudio.playbackRate = v;
      renderMenu();
    });
    segment($("langSeg"), [["hi", "हिन्दी"], ["en", "English"]], state.lang, (v) => {
      if (v === state.lang) return;
      state.lang = v;
      store.set("saathi.lang", v);
      applyLanguage();
    });
    segment($("sizeSeg"), t("sizes"), state.size, (v) => {
      state.size = v;
      store.set("saathi.size", v);
      document.body.dataset.size = v;
      renderMenu();
    });
  }

  function openMenu() {
    renderMenu();
    $("menu").hidden = false;
  }
  function closeMenu() {
    $("menu").hidden = true;
  }

  function applyLanguage() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const v = T[state.lang][node.dataset.i18n];
      if (typeof v === "string") node.textContent = v;
    });
    $("input").placeholder = state.lang === "hi" ? "लिखें या माइक दबाइए और बोलें" : "Type, or tap the mic to talk";
    document.body.dataset.size = state.size;
    renderMenu();
    if (state.profile) renderHeader();
    renderSteps();
    if (!$("onboard").hidden) {
      const step = $("onboard").dataset.step;
      if (step === "about") renderAbout();
      if (step === "topic") renderTopics();
      if (step === "persona") renderPersonas();
    }
    if (!state.health.ai_enabled) showNotice(t("demoMode"));
  }

  async function checkHealth() {
    if (window.SAATHI_DEMO) {
      state.health = { ai_enabled: false, wispr_enabled: false, voice: null };
    } else {
      try {
        const res = await fetch("/api/health");
        state.health = await res.json();
      } catch (_) {
        state.health = { ai_enabled: false, wispr_enabled: false };
      }
    }
    showNotice(state.health.ai_enabled ? "" : t("demoMode"));
  }

  function setTab(tab) {
    document.body.dataset.tab = tab;
  }

  // =====================================================================
  // Wire up
  // =====================================================================
  function wire() {
    const mic = $("holdMic");
    mic.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try {
        mic.setPointerCapture(e.pointerId);
      } catch (_) {}
      // Tap to talk: the first tap starts, the next tap sends.
      if (rec.active) return finishRecording();
      startRecording(e);
    });
    $("recPause").addEventListener("click", togglePause);
    $("recSend").addEventListener("click", () => finishRecording());
    $("recCancel").addEventListener("click", () => {
      rec.cancel = true;
      finishRecording();
    });
    mic.addEventListener("contextmenu", (e) => e.preventDefault());
    mic.addEventListener("keydown", (e) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        if (rec.active) finishRecording();
        else startRecording();
      }
    });

    $("input").addEventListener("input", syncComposer);
    $("typeForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = $("input").value;
      $("input").value = "";
      syncComposer();
      conv && (conv.failStreak = 0);
      handleUser(v);
    });
    $("menuBtn").addEventListener("click", openMenu);
    $("menuClose").addEventListener("click", closeMenu);
    $("menu").addEventListener("click", (e) => {
      if (e.target === $("menu")) closeMenu();
    });
    $("newChatBtn").addEventListener("click", () => {
      closeMenu();
      if (!state.profile) return;
      $("runner").hidden = true;
      $("exercises").hidden = true;
      startSession({ fresh: true });
      toast(t("newChatStarted"));
    });
    $("changeCompanion").addEventListener("click", () => {
      closeMenu();
      $("personaBtn").click();
    });
    $("exercisesBtn").addEventListener("click", openExercises);
    $("openExercises").addEventListener("click", openExercises);
    $("exClose").addEventListener("click", () => ($("exercises").hidden = true));
    $("exercises").addEventListener("click", (e) => {
      if (e.target === $("exercises")) $("exercises").hidden = true;
    });
    $("faqLink").href = state.lang === "hi" ? "/faq.html#hi" : "/faq.html";
    $("openSteps").addEventListener("click", () => {
      closeMenu();
      setTab("steps");
    });
    $("stepsBack").addEventListener("click", () => setTab("talk"));
    $("urgentBtn").addEventListener("click", openUrgent);
    $("urgentClose").addEventListener("click", () => ($("urgent").hidden = true));
    $("personaBtn").addEventListener("click", () => {
      if (!state.profile) return;
      draft.topic = state.profile.topic;
      draft.personaGender = state.profile.personaGender || "f";
      draft.suggested = state.profile.persona;
      draft.picked = state.profile.persona;
      draft.listGender = draft.personaGender;
      draft.showAll = true;
      renderPersonas();
      showStep("persona");
    });
    $("voiceToggle").addEventListener("change", () => {
      state.voice = $("voiceToggle").checked;
      store.set("saathi.voice", state.voice);
      if (!state.voice) stopSpeaking();
      renderMenu();
    });
    let armed = false;
    $("deleteData").addEventListener("click", () => {
      if (!armed) {
        armed = true;
        $("deleteData").textContent = t("deleteSure");
        setTimeout(() => {
          armed = false;
          $("deleteData").textContent = t("deleteData");
        }, 5000);
        return;
      }
      store.clearAll();
      location.reload();
    });
  }

  // =====================================================================
  // Start
  // =====================================================================
  wire();
  setupOnboarding();
  renderAllMarks();
  applyLanguage();
  checkHealth().then(() => {
    const force = location.hash === "#welcome" || new URLSearchParams(location.search).has("welcome");
    if (!state.profile || force) startOnboarding();
    else startSession({ ask: true });
  });
  setInterval(checkReminders, 5000);
  // For automated tests and demos: open any exercise directly.
  window.SaathiDebug = { runTool: (id) => runTool(E.tool(id, state.lang, pg(), ug()), () => {}) };
})();
