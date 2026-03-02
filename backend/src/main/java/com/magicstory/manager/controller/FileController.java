package com.magicstory.manager.controller;

import com.magicstory.manager.exception.BadRequestException;
import com.magicstory.manager.exception.NotFoundException;
import com.mongodb.client.gridfs.model.GridFSFile;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.bson.types.ObjectId;
import org.springframework.core.io.InputStreamResource;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsResource;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileController {

    private final GridFsTemplate gridFsTemplate;

    @GetMapping("/{fileId}")
    public ResponseEntity<InputStreamResource> getFile(@PathVariable String fileId) {
        if (!ObjectId.isValid(fileId)) {
            throw new BadRequestException("Invalid file id");
        }

        GridFSFile file = gridFsTemplate.findOne(new Query(Criteria.where("_id").is(new ObjectId(fileId))));
        if (file == null) {
            throw new NotFoundException("File not found with id: " + fileId);
        }

        try {
            GridFsResource resource = gridFsTemplate.getResource(file);
            String contentType = MediaType.IMAGE_JPEG_VALUE;
            if (file.getMetadata() != null) {
                String mimeType = file.getMetadata().getString("mimeType");
                if (mimeType != null && !mimeType.isBlank()) {
                    contentType = mimeType;
                }
            }

            return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + file.getFilename() + "\"")
                .contentLength(file.getLength())
                .contentType(MediaType.parseMediaType(contentType))
                .body(new InputStreamResource(resource.getInputStream()));
        } catch (IOException ex) {
            throw new BadRequestException("Failed to read file");
        }
    }
}
