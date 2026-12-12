package com.atlas.auth.controller;

import com.atlas.auth.config.exception.AuthServiceException;
import com.atlas.auth.domain.dto.CertificateClientGeneratedRequest;
import com.atlas.auth.domain.dto.CertificateInspectResponse;
import com.atlas.auth.domain.dto.CertificateServerGeneratedRequest;
import com.atlas.auth.domain.vo.CertificateChallengeVO;
import com.atlas.auth.enums.CertificateChallengePurpose;
import com.atlas.auth.enums.CertificateIdentityType;
import com.atlas.auth.service.CertificateService;
import com.atlas.common.core.response.Result;
import com.atlas.common.core.response.ResultGenerator;
import lombok.RequiredArgsConstructor;
import org.apache.velocity.shaded.commons.io.FilenameUtils;
import org.springframework.http.*;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * @Description
 * @Author ys
 * @Date 2026/11/13 13:11
 */
@RestController
@RequestMapping("/certificate")
@RequiredArgsConstructor
public class CertificateController {


    private final CertificateService certificateService;

    @PostMapping(value = "/challenge", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Result<CertificateChallengeVO>> createChallenge(
            @RequestHeader("Client-Cert") String clientCertificate,
            @RequestHeader(value = "Client-Cert-Chain", required = false) String clientCertificateChain,
            @RequestParam(defaultValue = "ACCOUNT_VERIFY") CertificateChallengePurpose purpose,
            @RequestParam(required = false) String codeChallenge) {
        CertificateChallengeVO challenge = certificateService.createCertificateChallenge(
                clientCertificate, clientCertificateChain, purpose, codeChallenge);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(ResultGenerator.ok(challenge));
    }

    // Atlas 生成密钥对并签发证书，直接返回 PKCS#12 文件。
    @PostMapping("/serverGenerated")
    public ResponseEntity<byte[]> serverGenerated(@RequestBody @Validated CertificateServerGeneratedRequest request) {

        byte[] bytes = certificateService.serverGenerated(request, CertificateIdentityType.USER);

        return fileResponse(bytes, "atlas-client.p12", MediaType.parseMediaType("application/x-pkcs12"));
    }

    @PostMapping("/clientGenerated")
    public ResponseEntity<byte[]> clientGenerated(@RequestBody @Validated CertificateClientGeneratedRequest request) {

        byte[] bytes = certificateService.clientGenerated(request, CertificateIdentityType.USER);

        return fileResponse(bytes, "atlas-client.crt", MediaType.parseMediaType("application/x-pem-file"));
    }

    @PostMapping(value = "/clientGenerated/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<byte[]> clientGeneratedUpload(@RequestPart("file") MultipartFile file,
                                                        @RequestParam("identity") String identity) {
        if (file == null || file.isEmpty()) {
            throw new AuthServiceException("CSR file is required");
        }
        String csr;
        try {
            csr = new String(file.getBytes(), StandardCharsets.US_ASCII);
        } catch (IOException e) {
            throw new AuthServiceException("Failed to read CSR file", e);
        }
        byte[] bytes = certificateService.clientGenerated(new CertificateClientGeneratedRequest(csr, identity), CertificateIdentityType.USER);
        return fileResponse(bytes, "atlas-client.crt", MediaType.parseMediaType("application/x-pem-file"));
    }

    @PostMapping(value = "/inspect", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Result<CertificateInspectResponse> inspect(@RequestPart("file") MultipartFile file, @RequestParam(value = "password", required = false) String password) {
        if (file == null || file.isEmpty()) {
            throw new AuthServiceException("CSR file is required");
        }
        String filename = file.getOriginalFilename();
        String extension = FilenameUtils.getExtension(filename).toLowerCase(Locale.ROOT);
        try (InputStream inputStream = file.getInputStream()) {
            CertificateInspectResponse response;
            switch (extension) {
                case "crt", "cer", "pem" -> response = certificateService.inspectX509(inputStream);
                case "p12", "pfx" -> response = certificateService.inspectPkcs12(inputStream, password);
                default -> throw new AuthServiceException("Unsupported certificate file type");
            }
            return ResultGenerator.ok(response);
        } catch (Exception e) {
            throw new AuthServiceException("Failed to read CSR file", e);
        }
    }

    private ResponseEntity<byte[]> fileResponse(byte[] bytes, String filename, MediaType mediaType) {

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(filename)
                                .build()
                                .toString())
                .cacheControl(CacheControl.noStore())
                .body(bytes);
    }

}
