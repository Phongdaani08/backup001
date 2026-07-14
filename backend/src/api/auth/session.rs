use super::get_secret_key;
use super::model::Claims;
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};

pub fn create_jwt_token(claims: &Claims) -> Result<String, String> {
    let secret = get_secret_key();
    encode(
        &Header::default(),
        claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )
    .map_err(|e| e.to_string())
}

pub fn decode_jwt_token(token: &str) -> Result<Claims, String> {
    let secret = get_secret_key();
    let validation = Validation::default();
    let token_data = decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &validation,
    )
    .map_err(|e| e.to_string())?;

    Ok(token_data.claims)
}
