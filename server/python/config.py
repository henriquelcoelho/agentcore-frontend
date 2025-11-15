"""AWS Configuration and Client Management"""
import boto3
from typing import Dict, Any

def get_bedrock_client(credentials: Dict[str, Any]):
    """Create Bedrock Agent client with credentials"""
    return boto3.client(
        'bedrock-agent',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )

def get_bedrock_runtime_client(credentials: Dict[str, Any]):
    """Create Bedrock Agent Runtime client"""
    return boto3.client(
        'bedrock-agent-runtime',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )

def get_s3_client(credentials: Dict[str, Any]):
    """Create S3 client for document uploads"""
    return boto3.client(
        's3',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )

def test_credentials(credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Test AWS credentials by calling STS GetCallerIdentity"""
    try:
        sts_client = boto3.client(
            'sts',
            aws_access_key_id=credentials.get('accessKeyId'),
            aws_secret_access_key=credentials.get('secretAccessKey'),
            region_name=credentials.get('region', 'us-east-1')
        )
        
        response = sts_client.get_caller_identity()
        
        return {
            'success': True,
            'accountId': response.get('Account'),
            'userId': response.get('UserId'),
            'arn': response.get('Arn')
        }
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }
