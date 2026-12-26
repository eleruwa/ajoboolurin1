<?php
http_response_code(410);
header('Content-Type: application/json; charset=UTF-8');
echo json_encode([
  'status' => 'error',
  'message' => 'The server-side form handler is retired. Use the palace contact page to prepare an email.'
]);
