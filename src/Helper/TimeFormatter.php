<?php
  namespace App\Helper;

  class TimeFormatter {
    public static function clockTimeToUnix($time): int {
      list($h, $m, $s) = explode(":",$time);
      return (int) $h * 3600 + (int) $m * 60 + (int) $s;
    }
    public static function unixToClockTime($unix): string {
      $hour = floor($unix / 3600);
      $minute = floor($unix % 3600) / 60;
      return sprintf("%02d:%02d", $hour, $minute);
    }
  }
?>
