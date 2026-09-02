<?php
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === realpath(__FILE__)) {
    http_response_code(404); exit;
}
?>
</div><!-- /.admin-content -->
</div><!-- /.admin-main -->
</div><!-- /.admin-wrap -->
<script src="/gadget/admin/admin.js"></script>
<?= $extraScripts ?? '' ?>
</body>
</html>
