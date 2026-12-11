<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method not allowed.']);
    exit;
}

if (!empty($_POST['website_url'] ?? '')) {
    http_response_code(200);
    echo json_encode(['status' => 'success', 'message' => 'Correspondence logged.']);
    exit;
}

$fullName     = trim(strip_tags((string) ($_POST['fullName'] ?? '')));
$email        = trim((string) filter_var($_POST['email'] ?? '', FILTER_SANITIZE_EMAIL));
$phone        = trim(strip_tags((string) ($_POST['phone'] ?? '')));
$inquiryType  = trim(strip_tags((string) ($_POST['inquiryType'] ?? '')));
$organization = trim(strip_tags((string) ($_POST['organization'] ?? 'Not Specified')));
$message      = trim(strip_tags((string) ($_POST['message'] ?? '')));

$fullName = preg_replace('/[\r\n\0]/', ' ', $fullName) ?? '';
$phone = preg_replace('/[\r\n\0]/', ' ', $phone) ?? '';
$organization = preg_replace('/[\r\n\0]/', ' ', $organization) ?? '';
$inquiryType = preg_replace('/[\r\n\0]/', ' ', $inquiryType) ?? '';

$lengths = [
    'name' => strlen($fullName),
    'email' => strlen($email),
    'phone' => strlen($phone),
    'inquiry' => strlen($inquiryType),
    'organization' => strlen($organization),
    'message' => strlen($message),
];

if ($lengths['name'] > 120 || $lengths['email'] > 254 || $lengths['phone'] > 40 ||
    $lengths['organization'] > 160 || $lengths['message'] > 3000 || $lengths['inquiry'] > 100) {
    http_response_code(422);
    echo json_encode([
        'status' => 'error',
        'message' => 'One or more fields exceed the permitted length.'
    ]);
    exit;
}

if ($fullName === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $phone === '' || $inquiryType === '' || $message === '') {
    http_response_code(422);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Please complete all required fields with a valid email address.'
    ]);
    exit;
}

$refCode = 'AFIN-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
$timestamp = date('l, j F Y \a\t g:i A') . ' (WAT)';

$secretariatEmail = 'secretariat@eleruwa.com.ng';
$mediaCopyEmail   = 'media@eleruwa.com.ng';
$fromAddress      = 'noreply@eleruwa.com.ng';

$subject = "[Palace Registry {$refCode}] {$inquiryType} — {$fullName}";

$emailBody = <<<EOT
PALACE OF THE ELERUWA OF ERUWALAND
OFFICE OF THE PALACE SECRETARIAT (www.eleruwa.com.ng)
============================================================
REGISTRY REFERENCE: {$refCode}
DATE RECEIVED:      {$timestamp}
CATEGORY:           {$inquiryType}

SENDER DETAILS
------------------------------------------------------------
Full Name & Title:  {$fullName}
Email Address:      {$email}
Telephone/WhatsApp: {$phone}
Quarter/Org:        {$organization}

CORRESPONDENCE / REQUEST SUMMARY
------------------------------------------------------------
{$message}

============================================================
Transmitted via the Official Royal Portal (www.eleruwa.com.ng).
EOT;

$headers = [
    "From: Palace of the Eleruwa Portal <{$fromAddress}>",
    "Reply-To: {$fullName} <{$email}>",
    "Cc: {$mediaCopyEmail}",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "X-Mailer: PHP/" . phpversion()
];

$sent = @mail($secretariatEmail, $subject, $emailBody, implode("\r\n", $headers));

if ($sent) {
    $ackSubject = "Palace Secretariat Acknowledgment [{$refCode}] — Palace of the Eleruwa";
    $ackBody = <<<EOT
Dear {$fullName},

Your correspondence to the Palace of the Eleruwa of Eruwaland (HRM Oba Samuel Adebayo Adegbola, Ajobo Olurin I) has been received and logged by the Palace Secretariat.

Registry Reference: {$refCode}
Subject: {$inquiryType}
Date Logged: {$timestamp}

Please quote your Registry Reference in any follow-up communication with the Secretariat.

Warm royal regards,

Office of the Palace Secretary
Afin Eleruwa, Oke-Oba, Eruwa, Oyo State
Official Portal: https://www.eleruwa.com.ng
EOT;

    $ackHeaders = [
        "From: Palace Secretariat - Eleruwa of Eruwaland <{$fromAddress}>",
        "Reply-To: {$secretariatEmail}",
        "MIME-Version: 1.0",
        "Content-Type: text/plain; charset=UTF-8"
    ];
    @mail($email, $ackSubject, $ackBody, implode("\r\n", $ackHeaders));

    echo json_encode([
        'status'    => 'success',
        'reference' => $refCode,
        'message'   => "Your correspondence has been logged with Reference {$refCode}. A confirmation receipt has been sent to {$email}."
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        'status'  => 'error',
        'message' => 'The mail server could not dispatch your request at this moment. Please email secretariat@eleruwa.com.ng directly.'
    ]);
}
