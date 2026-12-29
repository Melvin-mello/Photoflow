import assert from "node:assert/strict";

import {
  adjustmentFields,
  parseProposal,
  parseProposalText,
  validateProposalForRequest,
  InvalidProposalError,
} from "../supabase/functions/lumorama-ai/proposals.ts";

import {
  openaiAdapter,
} from "../supabase/functions/lumorama-ai/openai.ts";

import {
  geminiAdapter,
} from "../supabase/functions/lumorama-ai/gemini.ts";

import {
  chooseProvider,
  runAdapter,
} from "../supabase/functions/lumorama-ai/routing.ts";

import {
  ProviderConfigurationError,
  ProviderResponseError,
  UnsupportedCapabilityError,
  usageRecord,
} from "../supabase/functions/lumorama-ai/providerTypes.ts";

let checks=0;

function equal(a,b){
  assert.equal(a,b);
  checks++;
}

function ok(value){
  assert.ok(value);
  checks++;
}

function rejects(fn,error){
  assert.throws(fn,error);
  checks++;
}

async function rejectsAsync(fn,error){
  await assert.rejects(fn,error);
  checks++;
}

const input={
  version:1,
  requestId:"12345678-1234-4234-8234-123456789abc",
  provider:"auto",
  task:"photo_edit",
  prompt:"Make this warmer and cinematic.",
  history:[
    {role:"user",text:"I prefer a subtle look."},
    {role:"assistant",text:"I can prepare a preview."}
  ],
  imageConsent:false,
  project:{
    mode:"photo",
    width:1080,
    height:1080,
    selectedLayer:{
      id:"image_test",
      type:"image",
      locked:false
    }
  }
};

const proposal={
  message:"I have prepared a warmer cinematic preview.",
  operations:[
    {field:"warmth",value:18},
    {field:"contrast",value:12},
    {field:"vignette",value:8}
  ]
};

const openSettings={
  provider:"openai",
  model:"offline-test-model",
  outputTokenBudget:512
};

const geminiSettings={
  provider:"gemini",
  model:"offline-test-model",
  outputTokenBudget:512
};

equal(adjustmentFields.length,12);

for(const field of adjustmentFields){
  const parsed=parseProposal({
    message:"Adjustment proposal.",
    operations:[{field,value:25}]
  });

  equal(parsed.operations[0].field,field);
  equal(parsed.operations[0].value,25);
}

equal(parseProposal(proposal).operations.length,3);

equal(
  parseProposalText(JSON.stringify(proposal))
    .operations[0].value,
  18
);

const confirmed=validateProposalForRequest(input,proposal);

equal(confirmed.requiresConfirmation,true);
equal(confirmed.targetLayerId,"image_test");
equal(confirmed.requestId,input.requestId);

for(const invalid of [
  null,
  [],
  {},
  {message:"",operations:[]},
  {message:"x",operations:"unknown"},
  {message:"x",operations:[{field:"unknown",value:10}]},
  {message:"x",operations:[{field:"warmth",value:101}]},
  {message:"x",operations:[{field:"warmth",value:-101}]},
  {message:"x",operations:[{field:"grain",value:-1}]},
  {message:"x",operations:[{field:"warmth",value:2.5}]},
  {message:"x",operations:[{field:"contrast",value:NaN}]},
  {message:"x",operations:[{field:"fade",value:Infinity}]},
  {message:"x",operations:[{field:"contrast",value:"20"}]},
  {
    message:"x",
    operations:[
      {field:"warmth",value:1},
      {field:"warmth",value:2}
    ]
  },
  {
    message:"x",
    operations:[{
      field:"contrast",
      value:20,
      script:"not allowed"
    }]
  },
  {
    message:"x",
    operations:[],
    execute:true
  },
  {
    message:"x",
    operations:[],
    targetLayerId:"another-layer"
  },
  {
    message:"x".repeat(1601),
    operations:[]
  }
]){
  rejects(()=>parseProposal(invalid),InvalidProposalError);
}

rejects(
  ()=>parseProposalText("not JSON"),
  InvalidProposalError
);

rejects(
  ()=>parseProposalText("```json\n{}\n```"),
  InvalidProposalError
);

rejects(
  ()=>validateProposalForRequest(
    {...input,task:"chat"},
    proposal
  ),
  InvalidProposalError
);

rejects(
  ()=>validateProposalForRequest(
    {
      ...input,
      project:{
        ...input.project,
        selectedLayer:null
      }
    },
    proposal
  ),
  InvalidProposalError
);

rejects(
  ()=>validateProposalForRequest(
    {
      ...input,
      project:{
        ...input.project,
        selectedLayer:{
          ...input.project.selectedLayer,
          locked:true
        }
      }
    },
    proposal
  ),
  InvalidProposalError
);

rejects(
  ()=>validateProposalForRequest(
    {
      ...input,
      project:{
        ...input.project,
        selectedLayer:{
          ...input.project.selectedLayer,
          type:"text"
        }
      }
    },
    proposal
  ),
  InvalidProposalError
);

const chat=validateProposalForRequest(
  {...input,task:"chat"},
  {message:"How can I help?",operations:[]}
);

equal(chat.targetLayerId,null);

const open=openaiAdapter.prepare(input,openSettings);

equal(open.provider,"openai");
equal(open.endpoint,"https://api.openai.com/v1/responses");
equal(open.body.store,false);
equal(open.body.text.format.type,"json_schema");
equal(open.body.text.format.strict,true);

ok(open.body.input.includes(input.prompt));
ok(open.body.input.includes("subtle look"));
ok(!open.body.input.includes("image_test"));
ok(!JSON.stringify(open.body).includes("Authorization"));

const gemini=geminiAdapter.prepare(input,geminiSettings);

equal(gemini.provider,"gemini");

ok(
  gemini.endpoint.startsWith(
    "https://generativelanguage.googleapis.com/v1beta/models/"
  )
);

ok(!gemini.endpoint.includes("?"));

equal(
  gemini.body.generationConfig.responseMimeType,
  "application/json"
);

equal(
  gemini.body.generationConfig.candidateCount,
  1
);

ok(
  gemini.body.contents[0].parts[0].text.includes(
    input.prompt
  )
);

const rawOpen={
  status:"completed",
  output:[
    {
      type:"message",
      role:"assistant",
      content:[
        {
          type:"output_text",
          text:JSON.stringify(proposal)
        }
      ]
    }
  ],
  usage:{
    input_tokens:150,
    output_tokens:60,
    total_tokens:210
  }
};

const rawGemini={
  candidates:[
    {
      finishReason:"STOP",
      content:{
        role:"model",
        parts:[
          {text:JSON.stringify(proposal)}
        ]
      }
    }
  ],
  usageMetadata:{
    promptTokenCount:140,
    candidatesTokenCount:50,
    totalTokenCount:205
  }
};

equal(
  openaiAdapter.parse(rawOpen).usage.totalTokens,
  210
);

equal(
  geminiAdapter.parse(rawGemini).usage.totalTokens,
  205
);

equal(
  geminiAdapter.parse(rawGemini).proposal.operations.length,
  3
);

equal(
  openaiAdapter.parse(rawOpen).proposal.operations.length,
  3
);

rejects(
  ()=>openaiAdapter.parse({
    ...rawOpen,
    status:"incomplete"
  }),
  ProviderResponseError
);

rejects(
  ()=>openaiAdapter.parse({
    ...rawOpen,
    output:[{
      type:"message",
      role:"assistant",
      content:[{type:"refusal",refusal:"Unavailable"}]
    }]
  }),
  ProviderResponseError
);

rejects(
  ()=>openaiAdapter.parse({
    ...rawOpen,
    usage:null
  }),
  ProviderResponseError
);

rejects(
  ()=>geminiAdapter.parse({
    ...rawGemini,
    candidates:[{
      finishReason:"SAFETY"
    }]
  }),
  ProviderResponseError
);

rejects(
  ()=>geminiAdapter.parse({
    ...rawGemini,
    candidates:[]
  }),
  ProviderResponseError
);

rejects(
  ()=>geminiAdapter.parse({
    ...rawGemini,
    usageMetadata:{}
  }),
  ProviderResponseError
);

rejects(
  ()=>usageRecord(-1,10,20),
  ProviderResponseError
);

rejects(
  ()=>usageRecord(100,50,120),
  ProviderResponseError
);

rejects(
  ()=>usageRecord(1.5,10,20),
  ProviderResponseError
);

rejects(
  ()=>openaiAdapter.prepare(input,{
    ...openSettings,
    model:"https://unapproved.invalid"
  }),
  ProviderConfigurationError
);

rejects(
  ()=>geminiAdapter.prepare(input,{
    ...geminiSettings,
    model:"../invalid"
  }),
  ProviderConfigurationError
);

rejects(
  ()=>openaiAdapter.prepare(input,{
    ...openSettings,
    outputTokenBudget:0
  }),
  ProviderConfigurationError
);

for(const task of [
  "image_analysis",
  "image_generation",
  "image_edit",
  "video_edit"
]){
  rejects(
    ()=>openaiAdapter.prepare(
      {...input,task},
      openSettings
    ),
    UnsupportedCapabilityError
  );

  rejects(
    ()=>geminiAdapter.prepare(
      {...input,task},
      geminiSettings
    ),
    UnsupportedCapabilityError
  );
}

const all={
  openai:true,
  gemini:true,
  preferred:"openai"
};

equal(chooseProvider("auto",all),"openai");
equal(chooseProvider("gemini",all),"gemini");
equal(chooseProvider("openai",all),"openai");

equal(
  chooseProvider("auto",{
    ...all,
    preferred:"gemini"
  }),
  "gemini"
);

equal(
  chooseProvider("auto",{
    ...all,
    openai:false
  }),
  "gemini"
);

rejects(
  ()=>chooseProvider("openai",{
    ...all,
    openai:false
  }),
  ProviderConfigurationError
);

rejects(
  ()=>chooseProvider("auto",{
    ...all,
    openai:false,
    gemini:false
  }),
  ProviderConfigurationError
);

let mockCalls=0;

const mockOpen=async request=>{
  mockCalls++;
  equal(request.provider,"openai");
  return rawOpen;
};

const mockGemini=async request=>{
  mockCalls++;
  equal(request.provider,"gemini");
  return rawGemini;
};

const controller=new AbortController();

const resultOpen=await runAdapter(
  input,
  openSettings,
  mockOpen,
  controller.signal
);

equal(resultOpen.provider,"openai");
equal(resultOpen.proposal.requiresConfirmation,true);
equal(resultOpen.usage.totalTokens,210);

const resultGemini=await runAdapter(
  input,
  geminiSettings,
  mockGemini,
  controller.signal
);

equal(resultGemini.provider,"gemini");
equal(resultGemini.proposal.targetLayerId,"image_test");
equal(resultGemini.usage.totalTokens,205);

equal(mockCalls,2);

await rejectsAsync(
  ()=>runAdapter(
    {...input,provider:"gemini"},
    openSettings,
    mockOpen,
    controller.signal
  ),
  ProviderConfigurationError
);

const cancelled=new AbortController();
cancelled.abort();

await rejectsAsync(
  ()=>runAdapter(
    input,
    openSettings,
    mockOpen,
    cancelled.signal
  ),
  ProviderResponseError
);

equal(mockCalls,2);

await rejectsAsync(
  ()=>runAdapter(
    input,
    openSettings,
    async ()=>{
      throw new Error("Private provider diagnostics");
    },
    controller.signal
  ),
  ProviderResponseError
);

console.log("Provider assertions passed:",checks);
console.log("Mock provider requests:",mockCalls);
console.log("Real provider requests: 0");
