export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export const APP_TITLE = import.meta.env.VITE_APP_TITLE || "AgentCore Frontend";

export const APP_LOGO = "https://placehold.co/128x128/3B82F6/FFFFFF?text=AC";

// Generate login URL at runtime so redirect URI reflects the current origin.
export const getLoginUrl = () => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${oauthPortalUrl}/app-auth`);
  url.searchParams.set("appId", appId);
  url.searchParams.set("redirectUri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("type", "signIn");

  return url.toString();
};

// AWS Bedrock models
export const BEDROCK_MODELS = [
  { id: "anthropic.claude-3-5-sonnet-20241022-v2:0", name: "Claude 3.5 Sonnet v2" },
  { id: "anthropic.claude-3-5-sonnet-20240620-v1:0", name: "Claude 3.5 Sonnet" },
  { id: "anthropic.claude-3-opus-20240229-v1:0", name: "Claude 3 Opus" },
  { id: "anthropic.claude-3-sonnet-20240229-v1:0", name: "Claude 3 Sonnet" },
  { id: "anthropic.claude-3-haiku-20240307-v1:0", name: "Claude 3 Haiku" },
  { id: "amazon.titan-text-premier-v1:0", name: "Amazon Titan Text Premier" },
  { id: "meta.llama3-1-405b-instruct-v1:0", name: "Llama 3.1 405B" },
  { id: "meta.llama3-1-70b-instruct-v1:0", name: "Llama 3.1 70B" },
  { id: "mistral.mistral-large-2407-v1:0", name: "Mistral Large 2" },
];

// AWS regions
export const AWS_REGIONS = [
  { id: "us-east-1", name: "US East (N. Virginia)" },
  { id: "us-west-2", name: "US West (Oregon)" },
  { id: "eu-west-1", name: "Europe (Ireland)" },
  { id: "eu-central-1", name: "Europe (Frankfurt)" },
  { id: "ap-southeast-1", name: "Asia Pacific (Singapore)" },
  { id: "ap-northeast-1", name: "Asia Pacific (Tokyo)" },
];

// Agent frameworks
export const AGENT_FRAMEWORKS = [
  { id: "strands", name: "Strands" },
  { id: "langgraph", name: "LangGraph" },
  { id: "crewai", name: "CrewAI" },
  { id: "openai", name: "OpenAI Swarm" },
  { id: "autogen", name: "AutoGen" },
  { id: "custom", name: "Custom" },
];

// Vector store types
export const VECTOR_STORE_TYPES = [
  { id: "opensearch", name: "Amazon OpenSearch Serverless" },
  { id: "pinecone", name: "Pinecone" },
  { id: "redis", name: "Redis Enterprise Cloud" },
  { id: "rds", name: "Amazon Aurora PostgreSQL" },
];

// Data source types
export const DATA_SOURCE_TYPES = [
  { id: "s3", name: "Amazon S3" },
  { id: "web", name: "Web Crawler" },
  { id: "confluence", name: "Confluence" },
  { id: "salesforce", name: "Salesforce" },
  { id: "sharepoint", name: "SharePoint" },
];
